package vn.bossgroup.boctach.quotation.web;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record QuotationDetail(
        UUID id,
        String code,
        String customerName,
        String customerPhone,
        String customerAddress,
        String status,
        BigDecimal vatRate,
        BigDecimal discountPercent,
        BigDecimal subtotal,
        BigDecimal discountAmount,
        BigDecimal vatAmount,
        BigDecimal totalAmount,
        LocalDate validUntil,
        String notes,
        Instant createdAt,
        List<QuotationLineView> lines
) {
}
