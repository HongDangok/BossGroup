package vn.bossgroup.boctach.takeoff.service;

import vn.bossgroup.boctach.quotation.service.PricedBom;
import vn.bossgroup.boctach.takeoff.engine.TakeoffResult;
import vn.bossgroup.boctach.takeoff.rule.LoadedRule;
import vn.bossgroup.boctach.takeoff.web.TakeoffLineRequest;

import java.math.BigDecimal;
import java.util.Map;

public record PreparedLine(
        LoadedRule rule,
        BigDecimal quantity,
        Map<String, Double> input,
        TakeoffResult result,
        PricedBom pricing
) {
    public BigDecimal unitCost() {
        return pricing.total();
    }

    public BigDecimal amount() {
        return unitCost().multiply(quantity).setScale(2, java.math.RoundingMode.HALF_UP);
    }

    public static PreparedLine of(LoadedRule rule, TakeoffLineRequest request,
                                  TakeoffResult result, PricedBom pricing) {
        return new PreparedLine(rule, request.quantityOrOne(),
                request.input() == null ? Map.of() : request.input(), result, pricing);
    }
}
