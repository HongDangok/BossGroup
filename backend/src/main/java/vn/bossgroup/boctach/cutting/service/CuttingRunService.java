package vn.bossgroup.boctach.cutting.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.bossgroup.boctach.common.error.ApiException;
import vn.bossgroup.boctach.common.tenant.TenantContext;
import vn.bossgroup.boctach.iam.service.AuditService;
import vn.bossgroup.boctach.cutting.domain.AluminumRemnant;
import vn.bossgroup.boctach.cutting.domain.CuttingRun;
import vn.bossgroup.boctach.cutting.repository.AluminumRemnantRepository;
import vn.bossgroup.boctach.cutting.repository.CuttingRunRepository;
import vn.bossgroup.boctach.cutting.web.AluminumRemnantView;
import vn.bossgroup.boctach.cutting.web.CreateCuttingRunRequest;
import vn.bossgroup.boctach.cutting.web.CuttingRunView;
import vn.bossgroup.boctach.takeoff.engine.BomPart;
import vn.bossgroup.boctach.takeoff.rule.RuleRegistry;
import vn.bossgroup.boctach.takeoff.rule.SystemDefinition;
import vn.bossgroup.boctach.takeoff.service.TakeoffService;
import vn.bossgroup.boctach.takeoff.engine.TakeoffResult;
import vn.bossgroup.boctach.takeoff.web.TakeoffLineRequest;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class CuttingRunService {

    private static final int MAX_CUT_PIECES = 50_000;

    private final TakeoffService takeoffService;
    private final RuleRegistry ruleRegistry;
    private final CuttingRunRepository cuttingRunRepository;
    private final AluminumRemnantRepository remnantRepository;
    private final CuttingOptimizer optimizer;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;
    private final EntityManager entityManager;

    public CuttingRunService(TakeoffService takeoffService,
                             RuleRegistry ruleRegistry,
                             CuttingRunRepository cuttingRunRepository,
                             AluminumRemnantRepository remnantRepository,
                             AuditService auditService,
                             ObjectMapper objectMapper,
                             EntityManager entityManager) {
        this.takeoffService = takeoffService;
        this.ruleRegistry = ruleRegistry;
        this.cuttingRunRepository = cuttingRunRepository;
        this.remnantRepository = remnantRepository;
        this.optimizer = new CuttingOptimizer();
        this.auditService = auditService;
        this.objectMapper = objectMapper;
        this.entityManager = entityManager;
    }

    @Transactional
    public CuttingRunView create(CreateCuttingRunRequest request) {
        TenantContext.Actor actor = TenantContext.current()
                .orElseThrow(() -> new IllegalStateException("Không có tài khoản trong ngữ cảnh yêu cầu"));
        UUID tenantId = actor.tenantId();
        String ownerUsername = actor.username();
        if (ownerUsername == null || ownerUsername.isBlank()) {
            throw new IllegalStateException("Không xác định được tài khoản tạo lệnh cắt");
        }
        entityManager.createNativeQuery(
                        "with lock_result as materialized ("
                                + "select pg_advisory_xact_lock(hashtext(:tenantId), hashtext(:username))"
                                + ") select 1 from lock_result")
                .setParameter("tenantId", tenantId.toString())
                .setParameter("username", ownerUsername)
                .getSingleResult();

        List<CuttingOptimizer.CutPiece> pieces = new ArrayList<>();
        Map<String, Integer> stockLengths = new HashMap<>();
        for (TakeoffLineRequest line : request.lines()) {
            TakeoffResult result = takeoffService.evaluate(line);
            String variantCode = result.variant();
            SystemDefinition system = ruleRegistry.system(variantCode)
                    .orElseThrow(() -> ApiException.badRequest(
                            "CUTTING_SYSTEM_NOT_FOUND", "Không tìm thấy cấu hình hệ nhôm " + variantCode));
            int stockLength = requireBarLength(system, variantCode);
            stockLengths.put(variantCode, stockLength);

            int multiplier = wholeQuantity(line.quantityOrOne());
            for (BomPart part : result.parts()) {
                if (part.profile() == null || part.profile().isBlank()) {
                    throw ApiException.badRequest(
                            "CUTTING_PROFILE_REQUIRED", "Thiếu mã profile tại rule " + result.ruleCode());
                }
                int lengthMm = BigDecimal.valueOf(part.length())
                        .setScale(0, RoundingMode.HALF_UP)
                        .intValueExact();
                if (lengthMm + CuttingOptimizer.KERF_MM > stockLength) {
                    throw ApiException.badRequest("CUTTING_PART_TOO_LONG",
                            "Chi tiết " + part.profile() + " dài " + lengthMm
                                    + " mm vượt chiều dài cây " + stockLength + " mm");
                }

                long pieceCount = (long) part.qty() * multiplier;
                if (pieceCount < 0 || pieces.size() + pieceCount > MAX_CUT_PIECES) {
                    throw ApiException.badRequest("CUTTING_TOO_MANY_PIECES",
                            "Lệnh cắt vượt giới hạn " + MAX_CUT_PIECES + " chi tiết");
                }
                for (int index = 0; index < pieceCount; index++) {
                    pieces.add(new CuttingOptimizer.CutPiece(
                            variantCode,
                            part.profile(),
                            part.name() == null ? part.profile() : part.name(),
                            result.ruleCode(),
                            result.ruleName(),
                            part.role(),
                            part.angle(),
                            lengthMm));
                }
            }
        }

        List<AluminumRemnant> storedRemnants =
                remnantRepository.findByTenantIdAndOwnerUsernameOrderByVariantCodeAscProfileCodeAscLengthMmAsc(
                        tenantId, ownerUsername);
        List<CuttingOptimizer.RemnantStock> availableRemnants = storedRemnants.stream()
                .map(item -> new CuttingOptimizer.RemnantStock(
                        item.getId(), item.getVariantCode(), item.getProfileCode(), item.getLengthMm()))
                .toList();
        CuttingOptimizer.Plan plan;
        try {
            plan = optimizer.optimize(pieces, stockLengths, availableRemnants);
        } catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("CUTTING_PLAN_INVALID", ex.getMessage());
        }

        CuttingRun run = new CuttingRun();
        run.setTenantId(tenantId);
        run.setOwnerUsername(ownerUsername);
        run.setRequestPayload(objectMapper.valueToTree(request));
        run.setResultPayload(objectMapper.createObjectNode());
        cuttingRunRepository.saveAndFlush(run);

        Set<UUID> usedRemnantIds = new HashSet<>();
        int newStockBars = 0;
        int previousRemnantsUsed = 0;
        int kerfLossMm = 0;
        int scrapMm = 0;
        int remnantsSaved = 0;
        List<CuttingRunView.CutBarView> barViews = new ArrayList<>();
        List<AluminumRemnant> newRemnants = new ArrayList<>();

        for (CuttingOptimizer.BarPlan bar : plan.bars()) {
            boolean fromRemnant = bar.fromExistingRemnant();
            if (fromRemnant) {
                usedRemnantIds.add(bar.sourceRemnantId());
                previousRemnantsUsed++;
            } else {
                newStockBars++;
            }
            kerfLossMm += bar.kerfLossMm();
            if (bar.remnantLengthMm() > CuttingOptimizer.KERF_MM) {
                AluminumRemnant remnant = new AluminumRemnant();
                remnant.setTenantId(tenantId);
                remnant.setOwnerUsername(ownerUsername);
                remnant.setVariantCode(bar.variantCode());
                remnant.setProfileCode(bar.profileCode());
                remnant.setLengthMm(bar.remnantLengthMm());
                remnant.setSourceRunId(run.getId());
                newRemnants.add(remnant);
                remnantsSaved++;
            } else {
                scrapMm += bar.remnantLengthMm();
            }
            List<CuttingRunView.CutPieceView> cutViews = bar.pieces().stream()
                    .map(piece -> new CuttingRunView.CutPieceView(
                            piece.ruleCode(), piece.ruleName(), piece.role(), piece.angle(), piece.lengthMm()))
                    .toList();
            barViews.add(new CuttingRunView.CutBarView(
                    bar.variantCode(), bar.profileCode(), bar.profileName(), bar.initialLengthMm(),
                    bar.usedLengthMm(), bar.kerfLossMm(), bar.remnantLengthMm(),
                    bar.sourceRemnantId(), cutViews));
        }

        if (!usedRemnantIds.isEmpty()) {
            remnantRepository.deleteAll(storedRemnants.stream()
                    .filter(item -> usedRemnantIds.contains(item.getId()))
                    .toList());
        }

        CuttingRunView result = new CuttingRunView(
                run.getId(), run.getCreatedAt(), CuttingOptimizer.KERF_MM, newStockBars,
                previousRemnantsUsed, kerfLossMm, scrapMm, remnantsSaved, List.copyOf(barViews));
        run.setResultPayload(objectMapper.valueToTree(result));
        cuttingRunRepository.save(run);
        if (!newRemnants.isEmpty()) {
            remnantRepository.saveAll(newRemnants);
        }

        auditService.record("CUTTING_RUN_CREATE", "cutting_run", run.getId(), null,
                Map.of("bars", plan.bars().size(), "remnantsSaved", remnantsSaved));
        return result;
    }

    @Transactional(readOnly = true)
    public List<CuttingRunView> listRuns() {
        TenantContext.Actor actor = requireActor();
        return cuttingRunRepository
                .findByTenantIdAndOwnerUsernameOrderByCreatedAtDesc(actor.tenantId(), actor.username())
                .stream()
                .map(run -> objectMapper.convertValue(run.getResultPayload(), CuttingRunView.class))
                .toList();
    }

    @Transactional(readOnly = true)
    public CuttingRunView getRun(UUID id) {
        TenantContext.Actor actor = requireActor();
        CuttingRun run = cuttingRunRepository
                .findByIdAndTenantIdAndOwnerUsername(id, actor.tenantId(), actor.username())
                .orElseThrow(() -> ApiException.notFound(
                        "CUTTING_RUN_NOT_FOUND", "Không tìm thấy lệnh tối ưu cắt"));
        return objectMapper.convertValue(run.getResultPayload(), CuttingRunView.class);
    }

    @Transactional(readOnly = true)
    public List<AluminumRemnantView> listRemnants() {
        TenantContext.Actor actor = requireActor();
        return remnantRepository
                .findByTenantIdAndOwnerUsernameOrderByVariantCodeAscProfileCodeAscLengthMmAsc(
                        actor.tenantId(), actor.username())
                .stream()
                .map(item -> new AluminumRemnantView(
                        item.getId(), item.getVariantCode(), item.getProfileCode(),
                        item.getLengthMm(), item.getCreatedAt()))
                .toList();
    }

    private static int requireBarLength(SystemDefinition system, String variantCode) {
        Integer barLength = system.barLength();
        if (barLength == null || barLength <= CuttingOptimizer.KERF_MM) {
            throw ApiException.badRequest(
                    "CUTTING_BAR_LENGTH_REQUIRED", "Chưa cấu hình chiều dài cây cho hệ " + variantCode);
        }
        return barLength;
    }

    private static int wholeQuantity(BigDecimal quantity) {
        try {
            int value = quantity.intValueExact();
            if (value < 1) {
                throw ApiException.badRequest("CUTTING_QUANTITY_INVALID", "Số lượng cắt phải từ 1 bộ");
            }
            return value;
        } catch (ArithmeticException ex) {
            throw ApiException.badRequest("CUTTING_QUANTITY_INVALID",
                    "Tối ưu cắt chỉ hỗ trợ số lượng bộ nguyên");
        }
    }

    private static TenantContext.Actor requireActor() {
        TenantContext.Actor actor = TenantContext.current()
                .orElseThrow(() -> new IllegalStateException("Không có tài khoản trong ngữ cảnh yêu cầu"));
        if (actor.username() == null || actor.username().isBlank()) {
            throw new IllegalStateException("Không xác định được tài khoản");
        }
        return actor;
    }
}
