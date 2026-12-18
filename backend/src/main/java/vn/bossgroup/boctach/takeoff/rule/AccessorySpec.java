package vn.bossgroup.boctach.takeoff.rule;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AccessorySpec(
        String code,
        String name,
        String qty,
        String unit
) {
}
