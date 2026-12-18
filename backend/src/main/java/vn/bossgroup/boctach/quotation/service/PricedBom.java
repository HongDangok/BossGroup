package vn.bossgroup.boctach.quotation.service;

import java.math.BigDecimal;
import java.util.List;

public record PricedBom(
        String priceListCode,
        List<PricedComponent> components,
        BigDecimal total,
        List<String> warnings
) {
    public static PricedBom empty(String priceListCode, List<String> warnings) {
        return new PricedBom(priceListCode, List.of(), BigDecimal.ZERO, warnings);
    }

    public record PricedComponent(
            String itemType,
            String code,
            String name,
            String unit,
            BigDecimal quantity,
            BigDecimal unitPrice,
            BigDecimal amount
    ) {
    }
}
