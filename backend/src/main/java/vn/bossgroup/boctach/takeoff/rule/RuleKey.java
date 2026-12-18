package vn.bossgroup.boctach.takeoff.rule;

import java.util.Objects;

public record RuleKey(String variant, String category, String opening) {

    public RuleKey {
        Objects.requireNonNull(variant, "variant");
        Objects.requireNonNull(category, "category");
        Objects.requireNonNull(opening, "opening");
    }

    public String display() {
        return variant + "/" + category + "/" + opening;
    }
}
