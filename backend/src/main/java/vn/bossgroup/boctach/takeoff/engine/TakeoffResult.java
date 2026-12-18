package vn.bossgroup.boctach.takeoff.engine;

import java.util.List;
import java.util.Map;

public record TakeoffResult(
        String ruleCode,
        String ruleName,
        String variant,
        String category,
        String opening,
        Integer ruleVersion,
        Map<String, Double> variables,
        List<BomPart> parts,
        List<GlassLine> glass,
        List<PanelLine> panels,
        List<AccessoryLine> accessories
) {
}
