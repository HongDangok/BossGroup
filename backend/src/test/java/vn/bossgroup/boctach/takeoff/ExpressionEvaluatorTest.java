package vn.bossgroup.boctach.takeoff;

import org.junit.jupiter.api.Test;
import vn.bossgroup.boctach.takeoff.engine.ExpressionEvaluator;
import vn.bossgroup.boctach.takeoff.engine.RuleEvaluationException;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class ExpressionEvaluatorTest {

    private final Map<String, Double> vars = Map.of(
            "W", 1500.0,
            "a", 45.0,
            "n_canh", 2.0
    );

    @Test
    void evaluatesArithmeticPrecedence() {
        assertEquals(14.0, ExpressionEvaluator.evaluate("2 + 3 * 4", vars), 1e-9);
        assertEquals(20.0, ExpressionEvaluator.evaluate("(2 + 3) * 4", vars), 1e-9);
        assertEquals(1.0, ExpressionEvaluator.evaluate("10 / 5 - 1", vars), 1e-9);
    }

    @Test
    void evaluatesVariablesAndDecimals() {
        assertEquals(1410.0, ExpressionEvaluator.evaluate("W - 2*a", vars), 1e-9);
        assertEquals(705.0, ExpressionEvaluator.evaluate("(W - 2*a) / n_canh", vars), 1e-9);
        assertEquals(0.5, ExpressionEvaluator.evaluate(".5", vars), 1e-9);
    }

    @Test
    void supportsUnaryMinus() {
        assertEquals(-39.0, ExpressionEvaluator.evaluate("H - 40", Map.of("H", 1.0)), 1e-9);
        assertEquals(-5.0, ExpressionEvaluator.evaluate("-5", Map.of()), 1e-9);
        assertEquals(5.0, ExpressionEvaluator.evaluate("-(-5)", Map.of()), 1e-9);
    }

    @Test
    void rejectsUnknownVariable() {
        RuleEvaluationException ex = assertThrows(RuleEvaluationException.class,
                () -> ExpressionEvaluator.evaluate("W - unknown", vars));
        assertEquals("RULE_EXPRESSION_INVALID", ex.getCode());
    }

    @Test
    void rejectsDivisionByZero() {
        assertThrows(RuleEvaluationException.class,
                () -> ExpressionEvaluator.evaluate("W / (a - a)", vars));
    }

    @Test
    void rejectsMalformedExpression() {
        assertThrows(RuleEvaluationException.class, () -> ExpressionEvaluator.evaluate("W + (2", vars));
        assertThrows(RuleEvaluationException.class, () -> ExpressionEvaluator.evaluate("W 2", vars));
        assertThrows(RuleEvaluationException.class, () -> ExpressionEvaluator.evaluate("", vars));
    }
}
