package vn.bossgroup.boctach.takeoff.web;

import vn.bossgroup.boctach.quotation.service.PricedBom;
import vn.bossgroup.boctach.takeoff.engine.TakeoffResult;

import java.math.BigDecimal;
import java.util.Map;

public record TakeoffLineView(
        String ruleCode,
        String ruleName,
        String variant,
        String category,
        String opening,
        BigDecimal quantity,
        Map<String, Double> input,
        TakeoffResult result,
        PricedBom pricing,
        BigDecimal unitCost,
        BigDecimal amount
) {
}
