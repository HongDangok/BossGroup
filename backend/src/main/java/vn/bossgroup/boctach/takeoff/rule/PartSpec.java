package vn.bossgroup.boctach.takeoff.rule;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record PartSpec(
        String role,
        String profile,
        String name,
        String qty,
        String length,
        String angle
) {
}
