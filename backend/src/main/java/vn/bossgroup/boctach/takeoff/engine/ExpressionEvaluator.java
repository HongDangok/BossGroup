package vn.bossgroup.boctach.takeoff.engine;

import java.util.Locale;
import java.util.Map;

/**
 * Bộ tính biểu thức toán học tối giản, chạy trong sandbox (không eval mã tuỳ ý).
 * Hỗ trợ: số, biến, + - * /, ngoặc, dấu âm.
 */
public final class ExpressionEvaluator {

    private ExpressionEvaluator() {
    }

    public static double evaluate(String expression, Map<String, Double> variables) {
        if (expression == null || expression.isBlank()) {
            throw RuleEvaluationException.invalidExpression("Biểu thức rỗng");
        }
        Parser parser = new Parser(expression, variables);
        double value = parser.parseExpression();
        parser.skipWhitespace();
        if (!parser.atEnd()) {
            throw RuleEvaluationException.invalidExpression(
                    "Ký tự không hợp lệ tại vị trí " + parser.position() + " trong biểu thức: " + expression);
        }
        if (!Double.isFinite(value)) {
            throw RuleEvaluationException.invalidExpression("Biểu thức trả về giá trị không hữu hạn: " + expression);
        }
        return value;
    }

    private static final class Parser {

        private final String source;
        private final Map<String, Double> variables;
        private int pos;

        private Parser(String source, Map<String, Double> variables) {
            this.source = source;
            this.variables = variables;
        }

        private double parseExpression() {
            double value = parseTerm();
            while (true) {
                skipWhitespace();
                if (consume('+')) {
                    value += parseTerm();
                } else if (consume('-')) {
                    value -= parseTerm();
                } else {
                    return value;
                }
            }
        }

        private double parseTerm() {
            double value = parseUnary();
            while (true) {
                skipWhitespace();
                if (consume('*')) {
                    value *= parseUnary();
                } else if (consume('/')) {
                    double divisor = parseUnary();
                    if (divisor == 0.0) {
                        throw RuleEvaluationException.invalidExpression("Chia cho 0 trong biểu thức: " + source);
                    }
                    value /= divisor;
                } else {
                    return value;
                }
            }
        }

        private double parseUnary() {
            skipWhitespace();
            if (consume('-')) {
                return -parseUnary();
            }
            if (consume('+')) {
                return parseUnary();
            }
            return parsePrimary();
        }

        private double parsePrimary() {
            skipWhitespace();
            if (atEnd()) {
                throw RuleEvaluationException.invalidExpression("Biểu thức thiếu toán hạng: " + source);
            }
            char c = source.charAt(pos);
            if (c == '(') {
                pos++;
                double value = parseExpression();
                skipWhitespace();
                if (!consume(')')) {
                    throw RuleEvaluationException.invalidExpression("Thiếu dấu ')' trong biểu thức: " + source);
                }
                return value;
            }
            if (Character.isDigit(c) || c == '.') {
                return parseNumber();
            }
            if (Character.isLetter(c) || c == '_') {
                return parseIdentifier();
            }
            throw RuleEvaluationException.invalidExpression(
                    "Ký tự không hợp lệ '" + c + "' tại vị trí " + pos + " trong biểu thức: " + source);
        }

        private double parseNumber() {
            int start = pos;
            boolean dotSeen = false;
            while (!atEnd()) {
                char c = source.charAt(pos);
                if (Character.isDigit(c)) {
                    pos++;
                } else if (c == '.' && !dotSeen) {
                    dotSeen = true;
                    pos++;
                } else {
                    break;
                }
            }
            String text = source.substring(start, pos);
            if (text.equals(".")) {
                throw RuleEvaluationException.invalidExpression("Số không hợp lệ trong biểu thức: " + source);
            }
            try {
                return Double.parseDouble(text);
            } catch (NumberFormatException ex) {
                throw RuleEvaluationException.invalidExpression("Số không hợp lệ: " + text);
            }
        }

        private double parseIdentifier() {
            int start = pos;
            while (!atEnd()) {
                char c = source.charAt(pos);
                if (Character.isLetterOrDigit(c) || c == '_') {
                    pos++;
                } else {
                    break;
                }
            }
            String name = source.substring(start, pos);
            Double value = variables.get(name);
            if (value == null) {
                throw RuleEvaluationException.invalidExpression(
                        String.format(Locale.ROOT, "Biến chưa khai báo '%s' trong biểu thức: %s", name, source));
            }
            return value;
        }

        private boolean consume(char expected) {
            if (!atEnd() && source.charAt(pos) == expected) {
                pos++;
                return true;
            }
            return false;
        }

        private void skipWhitespace() {
            while (!atEnd() && Character.isWhitespace(source.charAt(pos))) {
                pos++;
            }
        }

        private boolean atEnd() {
            return pos >= source.length();
        }

        private int position() {
            return pos;
        }
    }
}
