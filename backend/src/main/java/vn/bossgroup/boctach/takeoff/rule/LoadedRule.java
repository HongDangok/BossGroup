package vn.bossgroup.boctach.takeoff.rule;

public record LoadedRule(RuleKey key, RuleDefinition definition, String sourcePath, String contentHash) {
}
