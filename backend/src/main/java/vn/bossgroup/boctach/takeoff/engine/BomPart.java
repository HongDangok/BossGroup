package vn.bossgroup.boctach.takeoff.engine;

public record BomPart(
        String role,
        String profile,
        String name,
        String angle,
        double length,
        int qty,
        String lengthExpr,
        String qtyExpr
) {
}
