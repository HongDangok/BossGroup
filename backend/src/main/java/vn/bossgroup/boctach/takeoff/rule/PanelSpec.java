package vn.bossgroup.boctach.takeoff.rule;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record PanelSpec(
        String code,
        String qty,
        String width,
        String height,
        String thickness
) {
}
