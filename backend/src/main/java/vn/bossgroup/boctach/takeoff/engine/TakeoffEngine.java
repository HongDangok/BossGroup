package vn.bossgroup.boctach.takeoff.engine;

import org.springframework.stereotype.Service;
import vn.bossgroup.boctach.takeoff.rule.AccessorySpec;
import vn.bossgroup.boctach.takeoff.rule.GlassSpec;
import vn.bossgroup.boctach.takeoff.rule.LoadedRule;
import vn.bossgroup.boctach.takeoff.rule.PanelSpec;
import vn.bossgroup.boctach.takeoff.rule.PartSpec;
import vn.bossgroup.boctach.takeoff.rule.RuleDefinition;
import vn.bossgroup.boctach.takeoff.rule.RuleKey;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class TakeoffEngine {

    public TakeoffResult evaluate(LoadedRule loadedRule, Map<String, Double> input) {
        return evaluate(loadedRule.key(), loadedRule.definition(), input);
    }

    public TakeoffResult evaluate(RuleKey key, RuleDefinition rule, Map<String, Double> input) {
        if (!rule.ready()) {
            throw RuleEvaluationException.invalidInput(
                    "Rule " + key.display() + " chưa có bộ quy tắc BOM (parts rỗng)");
        }

        Map<String, Double> variables = new LinkedHashMap<>(rule.params());
        Map<String, Double> supplied = input == null ? Map.of() : input;
        for (Map.Entry<String, Double> entry : supplied.entrySet()) {
            String name = entry.getKey();
            Double value = entry.getValue();
            if (value == null) {
                continue;
            }
            if (!variables.containsKey(name) && !"W".equals(name) && !"H".equals(name)) {
                throw RuleEvaluationException.invalidInput("Biến đầu vào không hợp lệ: " + name);
            }
            variables.put(name, value);
        }

        requirePositive(variables, "W", key);
        requirePositive(variables, "H", key);

        for (Map.Entry<String, String> derived : rule.derived().entrySet()) {
            double value = ExpressionEvaluator.evaluate(derived.getValue(), variables);
            variables.put(derived.getKey(), value);
        }

        List<BomPart> parts = new ArrayList<>();
        for (PartSpec spec : rule.parts()) {
            int qty = quantity(spec.qty(), variables, "parts[" + spec.role() + "].qty");
            if (qty <= 0) {
                continue;
            }
            double length = length(spec.length(), variables, "parts[" + spec.role() + "].length");
            parts.add(new BomPart(spec.role(), spec.profile(), spec.name(), spec.angle(),
                    length, qty, spec.length(), spec.qty()));
        }

        List<GlassLine> glass = new ArrayList<>();
        for (GlassSpec spec : rule.glass()) {
            int qty = quantity(spec.qty(), variables, "glass[" + spec.code() + "].qty");
            if (qty <= 0) {
                continue;
            }
            double width = length(spec.width(), variables, "glass[" + spec.code() + "].width");
            double height = length(spec.height(), variables, "glass[" + spec.code() + "].height");
            Double thickness = optionalNumber(spec.thickness(), variables, "glass[" + spec.code() + "].thickness");
            double area = area(width, height);
            glass.add(new GlassLine(spec.code(), width, height, qty, thickness, area, spec.width(), spec.height()));
        }

        List<PanelLine> panels = new ArrayList<>();
        for (PanelSpec spec : rule.panels()) {
            int qty = quantity(spec.qty(), variables, "panels[" + spec.code() + "].qty");
            if (qty <= 0) {
                continue;
            }
            double width = length(spec.width(), variables, "panels[" + spec.code() + "].width");
            double height = length(spec.height(), variables, "panels[" + spec.code() + "].height");
            Double thickness = optionalNumber(spec.thickness(), variables, "panels[" + spec.code() + "].thickness");
            double area = area(width, height);
            panels.add(new PanelLine(spec.code(), width, height, qty, thickness, area, spec.width(), spec.height()));
        }

        List<AccessoryLine> accessories = new ArrayList<>();
        for (AccessorySpec spec : rule.accessories()) {
            int qty = quantity(spec.qty(), variables, "accessories[" + spec.code() + "].qty");
            if (qty <= 0) {
                continue;
            }
            String unit = (spec.unit() == null || spec.unit().isBlank()) ? "cái" : spec.unit();
            accessories.add(new AccessoryLine(spec.code(), spec.name(), unit, qty, spec.qty()));
        }

        return new TakeoffResult(rule.code(), rule.name(), key.variant(), key.category(), key.opening(),
                rule.version(), Map.copyOf(variables), List.copyOf(parts), List.copyOf(glass),
                List.copyOf(panels), List.copyOf(accessories));
    }

    private static void requirePositive(Map<String, Double> variables, String name, RuleKey key) {
        Double value = variables.get(name);
        if (value == null) {
            throw RuleEvaluationException.invalidInput("Thiếu kích thước " + name + " cho rule " + key.display());
        }
        if (value <= 0) {
            throw RuleEvaluationException.invalidInput("Kích thước " + name + " phải > 0 cho rule " + key.display());
        }
    }

    private static double length(String expression, Map<String, Double> variables, String label) {
        double value = ExpressionEvaluator.evaluate(expression, variables);
        if (value <= 0) {
            throw RuleEvaluationException.invalidBom(
                    "Chiều dài không hợp lệ (" + value + ") tại " + label + " — kiểm tra kích thước đầu vào");
        }
        return round(value, 2);
    }

    private static Double optionalNumber(String expression, Map<String, Double> variables, String label) {
        if (expression == null || expression.isBlank()) {
            return null;
        }
        double value = ExpressionEvaluator.evaluate(expression, variables);
        if (value <= 0) {
            throw RuleEvaluationException.invalidBom("Giá trị không hợp lệ (" + value + ") tại " + label);
        }
        return round(value, 3);
    }

    private static int quantity(String expression, Map<String, Double> variables, String label) {
        double value = ExpressionEvaluator.evaluate(expression, variables);
        if (value < 0) {
            throw RuleEvaluationException.invalidBom("Số lượng âm (" + value + ") tại " + label);
        }
        long rounded = Math.round(value);
        if (Math.abs(value - rounded) > 1e-6) {
            throw RuleEvaluationException.invalidBom("Số lượng phải là số nguyên (" + value + ") tại " + label);
        }
        if (rounded > Integer.MAX_VALUE) {
            throw RuleEvaluationException.invalidBom("Số lượng quá lớn tại " + label);
        }
        return (int) rounded;
    }

    private static double area(double widthMm, double heightMm) {
        return round(widthMm * heightMm / 1_000_000d, 2);
    }

    private static double round(double value, int scale) {
        return BigDecimal.valueOf(value).setScale(scale, RoundingMode.HALF_UP).doubleValue();
    }
}
