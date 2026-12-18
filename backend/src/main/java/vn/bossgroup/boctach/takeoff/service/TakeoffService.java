package vn.bossgroup.boctach.takeoff.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.bossgroup.boctach.common.error.ApiException;
import vn.bossgroup.boctach.common.numbering.DocumentNumberService;
import vn.bossgroup.boctach.common.tenant.TenantContext;
import vn.bossgroup.boctach.common.web.PageResponse;
import vn.bossgroup.boctach.iam.service.AuditService;
import vn.bossgroup.boctach.quotation.service.PricedBom;
import vn.bossgroup.boctach.quotation.service.PricingService;
import vn.bossgroup.boctach.takeoff.domain.Takeoff;
import vn.bossgroup.boctach.takeoff.domain.TakeoffItem;
import vn.bossgroup.boctach.takeoff.engine.TakeoffEngine;
import vn.bossgroup.boctach.takeoff.engine.TakeoffResult;
import vn.bossgroup.boctach.takeoff.repository.TakeoffItemRepository;
import vn.bossgroup.boctach.takeoff.repository.TakeoffRepository;
import vn.bossgroup.boctach.takeoff.rule.LoadedRule;
import vn.bossgroup.boctach.takeoff.rule.RuleKey;
import vn.bossgroup.boctach.takeoff.rule.RuleRegistry;
import vn.bossgroup.boctach.takeoff.web.CreateTakeoffRequest;
import vn.bossgroup.boctach.takeoff.web.TakeoffDetail;
import vn.bossgroup.boctach.takeoff.web.TakeoffLineRequest;
import vn.bossgroup.boctach.takeoff.web.TakeoffLineView;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class TakeoffService {

    private final RuleRegistry ruleRegistry;
    private final TakeoffEngine takeoffEngine;
    private final PricingService pricingService;
    private final TakeoffRepository takeoffRepository;
    private final TakeoffItemRepository takeoffItemRepository;
    private final DocumentNumberService documentNumberService;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;

    public TakeoffService(RuleRegistry ruleRegistry,
                          TakeoffEngine takeoffEngine,
                          PricingService pricingService,
                          TakeoffRepository takeoffRepository,
                          TakeoffItemRepository takeoffItemRepository,
                          DocumentNumberService documentNumberService,
                          AuditService auditService,
                          ObjectMapper objectMapper) {
        this.ruleRegistry = ruleRegistry;
        this.takeoffEngine = takeoffEngine;
        this.pricingService = pricingService;
        this.takeoffRepository = takeoffRepository;
        this.takeoffItemRepository = takeoffItemRepository;
        this.documentNumberService = documentNumberService;
        this.auditService = auditService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<TakeoffLineView> preview(List<TakeoffLineRequest> lines) {
        List<TakeoffLineView> views = new ArrayList<>();
        for (TakeoffLineRequest line : lines) {
            PreparedLine prepared = prepare(line);
            views.add(toView(prepared));
        }
        return views;
    }

    public PreparedLine prepare(TakeoffLineRequest request) {
        LoadedRule rule = resolveRule(request);
        TakeoffResult result = evaluate(rule, request);
        PricedBom pricing = pricingService.price(result);
        return PreparedLine.of(rule, request, result, pricing);
    }

    public TakeoffResult evaluate(TakeoffLineRequest request) {
        LoadedRule rule = resolveRule(request);
        return evaluate(rule, request);
    }

    private TakeoffResult evaluate(LoadedRule rule, TakeoffLineRequest request) {
        return takeoffEngine.evaluate(rule, request.input() == null ? Map.of() : request.input());
    }

    @Transactional
    public TakeoffDetail create(CreateTakeoffRequest request) {
        UUID tenantId = TenantContext.requireTenantId();
        Takeoff takeoff = new Takeoff();
        takeoff.setTenantId(tenantId);
        takeoff.setCode(documentNumberService.next(tenantId, "BT"));
        takeoff.setTitle(request.title());
        takeoff.setNote(request.note());
        takeoff.setStatus("DRAFT");
        takeoffRepository.save(takeoff);

        List<PreparedLine> preparedLines = new ArrayList<>();
        int lineNo = 1;
        for (TakeoffLineRequest line : request.lines()) {
            PreparedLine prepared = prepare(line);
            preparedLines.add(prepared);
            TakeoffItem item = new TakeoffItem();
            item.setTenantId(tenantId);
            item.setTakeoffId(takeoff.getId());
            item.setLineNo(lineNo++);
            item.setVariant(prepared.result().variant());
            item.setCategory(prepared.result().category());
            item.setOpening(prepared.result().opening());
            item.setQuantity(prepared.quantity());
            item.setInput(objectMapper.valueToTree(prepared.input()));
            item.setResult(encodeResult(prepared));
            item.setUnitCost(prepared.unitCost());
            takeoffItemRepository.save(item);
        }

        auditService.record("TAKEOFF_CREATE", "takeoff", takeoff.getId(), null,
                Map.of("code", takeoff.getCode(), "title", takeoff.getTitle(), "lines", preparedLines.size()));

        return detail(takeoff, preparedLines.stream().map(this::toView).toList());
    }

    @Transactional(readOnly = true)
    public PageResponse<TakeoffSummary> list(int page, int size) {
        UUID tenantId = TenantContext.requireTenantId();
        String username = TenantContext.username()
                .orElseThrow(() -> new IllegalStateException("Không có tài khoản trong ngữ cảnh yêu cầu"));
        Page<Takeoff> result = takeoffRepository.findByTenantIdAndCreatedBy(tenantId, username,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
        return PageResponse.of(result.map(TakeoffSummary::of));
    }

    @Transactional(readOnly = true)
    public TakeoffDetail get(UUID id) {
        UUID tenantId = TenantContext.requireTenantId();
        String username = TenantContext.username()
                .orElseThrow(() -> new IllegalStateException("Không có tài khoản trong ngữ cảnh yêu cầu"));
        Takeoff takeoff = takeoffRepository.findByIdAndTenantIdAndCreatedBy(id, tenantId, username)
                .orElseThrow(() -> ApiException.notFound("TAKEOFF_NOT_FOUND", "Không tìm thấy bản bóc tách"));
        List<TakeoffLineView> lines = takeoffItemRepository.findByTakeoffIdOrderByLineNoAsc(id).stream()
                .map(this::toView)
                .toList();
        return detail(takeoff, lines);
    }

    private TakeoffDetail detail(Takeoff takeoff, List<TakeoffLineView> lines) {
        return new TakeoffDetail(takeoff.getId(), takeoff.getCode(), takeoff.getTitle(), takeoff.getStatus(),
                takeoff.getNote(), takeoff.getCreatedAt(), lines);
    }

    private LoadedRule resolveRule(TakeoffLineRequest request) {
        if (request.ruleCode() != null && !request.ruleCode().isBlank()) {
            return ruleRegistry.findByCode(request.ruleCode().trim())
                    .orElseThrow(() -> ApiException.notFound("RULE_NOT_FOUND",
                            "Không tìm thấy rule " + request.ruleCode()));
        }
        if (request.variant() == null || request.category() == null || request.opening() == null) {
            throw ApiException.badRequest("RULE_KEY_REQUIRED",
                    "Cần truyền ruleCode hoặc đủ variant/category/opening");
        }
        RuleKey key = new RuleKey(request.variant(), request.category(), request.opening());
        return ruleRegistry.find(key)
                .orElseThrow(() -> ApiException.notFound("RULE_NOT_FOUND",
                        "Không tìm thấy rule " + key.display()));
    }

    private TakeoffLineView toView(PreparedLine prepared) {
        return new TakeoffLineView(
                prepared.result().ruleCode(),
                prepared.result().ruleName(),
                prepared.result().variant(),
                prepared.result().category(),
                prepared.result().opening(),
                prepared.quantity(),
                prepared.input(),
                prepared.result(),
                prepared.pricing(),
                prepared.unitCost(),
                prepared.amount());
    }

    private TakeoffLineView toView(TakeoffItem item) {
        JsonNode stored = item.getResult();
        JsonNode bom = stored.has("bom") ? stored.get("bom") : stored;
        TakeoffResult result = objectMapper.convertValue(bom, TakeoffResult.class);
        PricedBom pricing = stored.has("pricing")
                ? objectMapper.convertValue(stored.get("pricing"), PricedBom.class)
                : PricedBom.empty(null, List.of());
        @SuppressWarnings("unchecked")
        Map<String, Double> input = objectMapper.convertValue(item.getInput(), Map.class);
        return new TakeoffLineView(result.ruleCode(), result.ruleName(), result.variant(), result.category(),
                result.opening(), item.getQuantity(), input, result, pricing, item.getUnitCost(),
                item.getUnitCost().multiply(item.getQuantity()));
    }

    private JsonNode encodeResult(PreparedLine prepared) {
        com.fasterxml.jackson.databind.node.ObjectNode node = objectMapper.createObjectNode();
        node.set("bom", objectMapper.valueToTree(prepared.result()));
        node.set("pricing", objectMapper.valueToTree(prepared.pricing()));
        return node;
    }

    public record TakeoffSummary(UUID id, String code, String title, String status,
                                 Instant createdAt) {
        static TakeoffSummary of(Takeoff takeoff) {
            return new TakeoffSummary(takeoff.getId(), takeoff.getCode(), takeoff.getTitle(),
                    takeoff.getStatus(), takeoff.getCreatedAt());
        }
    }
}
