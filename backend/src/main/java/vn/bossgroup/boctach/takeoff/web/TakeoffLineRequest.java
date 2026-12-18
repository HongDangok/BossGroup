package vn.bossgroup.boctach.takeoff.web;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.Map;

/**
 * Một dòng bóc tách. Có thể truyền ruleCode hoặc bộ variant/category/opening.
 */
public record TakeoffLineRequest(
        String variant,
        String category,
        String opening,
        String ruleCode,
        @DecimalMin(value = "0.001", message = "Số lượng phải lớn hơn 0")
        BigDecimal quantity,
        @NotNull(message = "Thiếu thông số đầu vào")
        Map<String, Double> input
) {
    public BigDecimal quantityOrOne() {
        return quantity == null ? BigDecimal.ONE : quantity;
    }
}
