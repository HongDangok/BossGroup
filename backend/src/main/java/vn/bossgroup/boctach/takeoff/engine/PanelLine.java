package vn.bossgroup.boctach.takeoff.engine;

public record PanelLine(
        String code,
        double width,
        double height,
        int qty,
        Double thickness,
        double areaM2,
        String widthExpr,
        String heightExpr
) {
}
