package vn.bossgroup.boctach.quotation.web;

import vn.bossgroup.boctach.quotation.service.PricedBom;
import vn.bossgroup.boctach.takeoff.engine.TakeoffResult;

import java.math.BigDecimal;
import java.util.Map;

public record QuotationLineView(
        int lineNo,
        String description,
        String variant,
        String category,
        String opening,
        BigDecimal quantity,
        BigDecimal unitPrice,
        BigDecimal amount,
        Map<String, Double> input,
        TakeoffResult bom,
        PricedBom pricing
) {
}
