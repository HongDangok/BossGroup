package vn.bossgroup.boctach.takeoff.rule;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public record SystemDefinition(
        String code,
        String name,
        Double aluminumThickness,
        Integer barLength,
        Integer cutAngle,
        Double glassThickness,
        Map<String, Boolean> categories,
        List<ProfileDefinition> profiles
) {

    public SystemDefinition {
        categories = categories == null ? Map.of() : categories;
        profiles = profiles == null ? List.of() : profiles;
    }
}
