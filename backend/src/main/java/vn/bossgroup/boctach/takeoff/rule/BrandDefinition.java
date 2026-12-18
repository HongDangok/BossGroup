package vn.bossgroup.boctach.takeoff.rule;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record BrandDefinition(String code, String name) {
}
