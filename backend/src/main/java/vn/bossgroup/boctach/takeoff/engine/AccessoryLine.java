package vn.bossgroup.boctach.takeoff.engine;

public record AccessoryLine(
        String code,
        String name,
        String unit,
        int qty,
        String qtyExpr
) {
}
