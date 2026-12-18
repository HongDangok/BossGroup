package vn.bossgroup.boctach.takeoff.engine;

public class RuleEvaluationException extends RuntimeException {

    private final String code;

    public RuleEvaluationException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String getCode() {
        return code;
    }

    public static RuleEvaluationException invalidExpression(String message) {
        return new RuleEvaluationException("RULE_EXPRESSION_INVALID", message);
    }

    public static RuleEvaluationException invalidInput(String message) {
        return new RuleEvaluationException("RULE_INPUT_INVALID", message);
    }

    public static RuleEvaluationException invalidBom(String message) {
        return new RuleEvaluationException("RULE_BOM_INVALID", message);
    }
}
