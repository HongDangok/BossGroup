package vn.bossgroup.boctach.quotation.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.bossgroup.boctach.common.config.AppProperties;
import vn.bossgroup.boctach.common.error.ApiException;
import vn.bossgroup.boctach.common.numbering.DocumentNumberService;
import vn.bossgroup.boctach.common.tenant.TenantContext;
import vn.bossgroup.boctach.common.web.PageResponse;
import vn.bossgroup.boctach.iam.service.AuditService;
import vn.bossgroup.boctach.quotation.domain.Quotation;
import vn.bossgroup.boctach.quotation.domain.QuotationItem;
import vn.bossgroup.boctach.quotation.repository.QuotationItemRepository;
import vn.bossgroup.boctach.quotation.repository.QuotationRepository;
import vn.bossgroup.boctach.quotation.web.CreateQuotationRequest;
import vn.bossgroup.boctach.quotation.web.QuotationDetail;
import vn.bossgroup.boctach.quotation.web.QuotationLineView;
import vn.bossgroup.boctach.takeoff.engine.TakeoffResult;
import vn.bossgroup.boctach.takeoff.service.PreparedLine;
import vn.bossgroup.boctach.takeoff.service.TakeoffService;
import vn.bossgroup.boctach.takeoff.web.TakeoffLineRequest;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
public class QuotationService {

    private final QuotationRepository quotationRepository;
    private final QuotationItemRepository quotationItemRepository;
    private final TakeoffService takeoffService;
    private final DocumentNumberService documentNumberService;
    private final AuditService auditService;
    private final AppProperties appProperties;
    private final ObjectMapper objectMapper;

    public QuotationService(QuotationRepository quotationRepository,
                            QuotationItemRepository quotationItemRepository,
                            TakeoffService takeoffService,
                            DocumentNumberService documentNumberService,
                            AuditService auditService,
                            AppProperties appProperties,
                            ObjectMapper objectMapper) {
        this.quotationRepository = quotationRepository;
        this.quotationItemRepository = quotationItemRepository;
        this.takeoffService = takeoffService;
        this.documentNumberService = documentNumberService;
        this.auditService = auditService;
        this.appProperties = appProperties;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public QuotationDetail create(CreateQuotationRequest request) {
        UUID tenantId = TenantContext.requireTenantId();
        List<PreparedLine> prepared = new ArrayList<>();
        List<QuotationLineView> views = new ArrayList<>();
        for (int i = 0; i < request.lines().size(); i++) {
            PreparedLine line = takeoffService.prepare(request.lines().get(i));
            prepared.add(line);
            views.add(toView(i + 1, line, request.lines().get(i)));
        }

        BigDecimal subtotal = views.stream().map(QuotationLineView::amount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal discountPercent = request.discountPercent() == null
                ? BigDecimal.ZERO : request.discountPercent();
        BigDecimal discountAmount = subtotal.multiply(discountPercent)
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        BigDecimal afterDiscount = subtotal.subtract(discountAmount);
        BigDecimal vatRate = request.vatRate() == null
                ? appProperties.pricing().defaultVatRate() : request.vatRate();
        BigDecimal vatAmount = afterDiscount.multiply(vatRate).setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalAmount = roundThousand(afterDiscount.add(vatAmount));

        Quotation quotation = new Quotation();
        quotation.setTenantId(tenantId);
        quotation.setCode(documentNumberService.next(tenantId, "BG"));
        quotation.setCustomerName(request.customerName());
        quotation.setCustomerPhone(request.customerPhone());
        quotation.setCustomerAddress(request.customerAddress());
        quotation.setStatus("DRAFT");
        quotation.setVatRate(vatRate);
        quotation.setDiscountPercent(discountPercent);
        quotation.setSubtotal(subtotal);
        quotation.setDiscountAmount(discountAmount);
        quotation.setVatAmount(vatAmount);
        quotation.setTotalAmount(totalAmount);
        quotation.setValidUntil(request.validUntil());
        quotation.setNotes(request.notes());
        quotationRepository.save(quotation);

        for (int i = 0; i < prepared.size(); i++) {
            PreparedLine line = prepared.get(i);
            QuotationLineView view = views.get(i);
            QuotationItem item = new QuotationItem();
            item.setTenantId(tenantId);
            item.setQuotationId(quotation.getId());
            item.setLineNo(view.lineNo());
            item.setDescription(view.description());
            item.setVariant(view.variant());
            item.setCategory(view.category());
            item.setOpening(view.opening());
            item.setQuantity(view.quantity());
            item.setUnitPrice(view.unitPrice());
            item.setAmount(view.amount());
            item.setInput(objectMapper.valueToTree(line.input()));
            item.setBom(encodeBom(line));
            quotationItemRepository.save(item);
        }

        QuotationDetail detail = detail(quotation, views);
        quotation.setSnapshot(objectMapper.valueToTree(detail));
        quotationRepository.save(quotation);

        auditService.record("QUOTATION_CREATE", "quotation", quotation.getId(), null,
                Map.of("code", quotation.getCode(), "customer", quotation.getCustomerName(),
                        "total", quotation.getTotalAmount(), "lines", views.size()));
        return detail;
    }

    @Transactional(readOnly = true)
    public PageResponse<QuotationSummary> list(int page, int size) {
        UUID tenantId = TenantContext.requireTenantId();
        Page<Quotation> result = quotationRepository.findByTenantId(tenantId,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
        return PageResponse.of(result.map(QuotationSummary::of));
    }

    @Transactional(readOnly = true)
    public QuotationDetail get(UUID id) {
        UUID tenantId = TenantContext.requireTenantId();
        Quotation quotation = quotationRepository.findByIdAndTenantId(id, tenantId)
                .orElseThrow(() -> ApiException.notFound("QUOTATION_NOT_FOUND", "Không tìm thấy báo giá"));
        List<QuotationLineView> lines = quotationItemRepository
                .findByQuotationIdOrderByLineNoAsc(id).stream()
                .map(this::toView)
                .toList();
        return detail(quotation, lines);
    }

    private QuotationDetail detail(Quotation quotation, List<QuotationLineView> lines) {
        return new QuotationDetail(quotation.getId(), quotation.getCode(),
                quotation.getCustomerName(), quotation.getCustomerPhone(), quotation.getCustomerAddress(),
                quotation.getStatus(), quotation.getVatRate(), quotation.getDiscountPercent(),
                quotation.getSubtotal(), quotation.getDiscountAmount(), quotation.getVatAmount(),
                quotation.getTotalAmount(), quotation.getValidUntil(), quotation.getNotes(),
                quotation.getCreatedAt(), lines);
    }

    private QuotationLineView toView(int lineNo, PreparedLine line, TakeoffLineRequest request) {
        BigDecimal amount = line.unitCost().multiply(line.quantity()).setScale(2, RoundingMode.HALF_UP);
        return new QuotationLineView(lineNo, describe(line), line.result().variant(),
                line.result().category(), line.result().opening(), line.quantity(),
                line.unitCost(), amount, line.input(), line.result(), line.pricing());
    }

    private QuotationLineView toView(QuotationItem item) {
        JsonNode stored = item.getBom();
        JsonNode bom = stored.has("bom") ? stored.get("bom") : stored;
        TakeoffResult result = objectMapper.convertValue(bom, TakeoffResult.class);
        PricedBom pricing = stored.has("pricing")
                ? objectMapper.convertValue(stored.get("pricing"), PricedBom.class)
                : PricedBom.empty(null, List.of());
        @SuppressWarnings("unchecked")
        Map<String, Double> input = objectMapper.convertValue(item.getInput(), Map.class);
        return new QuotationLineView(item.getLineNo(), item.getDescription(), item.getVariant(),
                item.getCategory(), item.getOpening(), item.getQuantity(), item.getUnitPrice(),
                item.getAmount(), input, result, pricing);
    }

    private String describe(PreparedLine line) {
        String name = line.result().ruleName() == null ? line.result().ruleCode() : line.result().ruleName();
        Double width = line.input().get("W");
        Double height = line.input().get("H");
        if (width == null || height == null) {
            return name;
        }
        return "%s (%s x %s)".formatted(name,
                formatMm(width), formatMm(height));
    }

    private static String formatMm(Double value) {
        return String.format(Locale.US, "%.0f", value);
    }

    private JsonNode encodeBom(PreparedLine line) {
        com.fasterxml.jackson.databind.node.ObjectNode node = objectMapper.createObjectNode();
        node.set("bom", objectMapper.valueToTree(line.result()));
        node.set("pricing", objectMapper.valueToTree(line.pricing()));
        return node;
    }

    private static BigDecimal roundThousand(BigDecimal value) {
        return value.divide(BigDecimal.valueOf(1000), 0, RoundingMode.HALF_UP)
                .multiply(BigDecimal.valueOf(1000))
                .setScale(0, RoundingMode.HALF_UP);
    }

    public record QuotationSummary(UUID id, String code, String customerName, String status,
                                   BigDecimal totalAmount, Instant createdAt) {
        static QuotationSummary of(Quotation quotation) {
            return new QuotationSummary(quotation.getId(), quotation.getCode(),
                    quotation.getCustomerName(), quotation.getStatus(),
                    quotation.getTotalAmount(), quotation.getCreatedAt());
        }
    }
}
