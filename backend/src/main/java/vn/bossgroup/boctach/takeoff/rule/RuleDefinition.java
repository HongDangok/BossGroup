package vn.bossgroup.boctach.takeoff.rule;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public record RuleDefinition(
        String code,
        String name,
        String system,
        String category,
        String opening,
        Integer version,
        @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd")
        LocalDate effectiveFrom,
        Map<String, Double> params,
        Map<String, String> derived,
        List<PartSpec> parts,
        List<GlassSpec> glass,
        List<PanelSpec> panels,
        List<AccessorySpec> accessories
) {

    public RuleDefinition {
        params = params == null ? Map.of() : params;
        derived = derived == null ? Map.of() : derived;
        parts = parts == null ? List.of() : parts;
        glass = glass == null ? List.of() : glass;
        panels = panels == null ? List.of() : panels;
        accessories = accessories == null ? List.of() : accessories;
    }

    public boolean ready() {
        return !parts.isEmpty();
    }

    public RuleKey key() {
        return new RuleKey(system, category, opening);
    }
}
