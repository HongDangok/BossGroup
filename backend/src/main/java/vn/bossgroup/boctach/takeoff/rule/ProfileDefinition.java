package vn.bossgroup.boctach.takeoff.rule;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record ProfileDefinition(
        String code,
        String role,
        String name,
        Double weightPerM,
        Double pricePerM
) {
}
