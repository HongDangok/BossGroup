package vn.bossgroup.boctach.takeoff;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import vn.bossgroup.boctach.takeoff.engine.BomPart;
import vn.bossgroup.boctach.takeoff.engine.GlassLine;
import vn.bossgroup.boctach.takeoff.engine.TakeoffEngine;
import vn.bossgroup.boctach.takeoff.engine.TakeoffResult;
import vn.bossgroup.boctach.takeoff.rule.LoadedRule;
import vn.bossgroup.boctach.takeoff.rule.RuleKey;
import vn.bossgroup.boctach.takeoff.rule.RuleRegistry;
import vn.bossgroup.boctach.takeoff.rule.RuleYaml;

import java.io.InputStream;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;

/**
 * Tự quét toàn bộ src/test/resources/rule-cases. Thêm hệ nhánh mới chỉ cần thêm ca mẫu.
 */
class RuleGoldenMasterTest {

    private static final String CASE_ROOT = "/rule-cases/";

    private static RuleRegistry registry;
    private static TakeoffEngine engine;

    @BeforeAll
    static void setUp() {
        registry = new RuleRegistry();
        engine = new TakeoffEngine();
    }

    @Test
    void allCompleteGoldenCasesMatchBom() throws Exception {
        PathMatchingResourcePatternResolver resolver = new PathMatchingResourcePatternResolver();
        Resource[] resources = resolver.getResources("classpath*:rule-cases/**/*.yaml");
        Arrays.sort(resources, Comparator.comparing(Resource::getDescription));

        List<String> executed = new ArrayList<>();
        for (Resource resource : resources) {
            String relative = relativePath(resource);
            if (relative == null) {
                continue;
            }
            String[] parts = relative.split("/");
            if (parts.length != 5) {
                continue;
            }
            GoldenCase golden;
            try (InputStream in = resource.getInputStream()) {
                golden = RuleYaml.mapper().readValue(in, GoldenCase.class);
            }
            if (golden.input() == null || golden.expected() == null || golden.expected().parts() == null) {
                continue;
            }
            String variant = parts[0] + "/" + parts[1];
            RuleKey key = new RuleKey(variant, parts[2], parts[3]);
            LoadedRule rule = registry.find(key)
                    .orElseThrow(() -> new AssertionError("Không tìm thấy rule cho ca " + relative));
            TakeoffResult actual = engine.evaluate(rule, golden.input());
            compare(relative, golden.expected(), actual);
            executed.add(relative + " — " + golden.name());
        }

        executed.forEach(name -> System.out.println("[golden-master] PASS " + name));
        assertTrue(executed.size() >= 3,
                "Cần ít nhất 3 ca mẫu vàng đầy đủ, hiện có " + executed.size());
    }

    @Test
    void everyReadyRuleEvaluatesWithStandardSize() {
        int count = 0;
        for (LoadedRule rule : registry.allRules()) {
            if (!rule.definition().ready()) {
                continue;
            }
            try {
                TakeoffResult result = engine.evaluate(rule, Map.of("W", 1500.0, "H", 2000.0));
                assertNotNull(result.parts());
                assertTrue(!result.parts().isEmpty(), "BOM rỗng cho " + rule.key().display());
                count++;
            } catch (RuntimeException ex) {
                fail("Rule " + rule.key().display() + " lỗi khi tính kích thước chuẩn: " + ex.getMessage(), ex);
            }
        }
        assertTrue(count >= 2, "Cần ít nhất 2 rule đủ BOM, hiện có " + count);
    }

    private static void compare(String caseName, Expected expected, TakeoffResult actual) {
        assertEquals(expected.parts().size(), actual.parts().size(),
                "Số dòng nhôm không khớp ở " + caseName);
        for (int i = 0; i < expected.parts().size(); i++) {
            ExpectedPart want = expected.parts().get(i);
            BomPart got = actual.parts().get(i);
            assertEquals(want.profile(), got.profile(), "Sai profile dòng " + (i + 1) + " ở " + caseName);
            assertClose(want.length(), got.length(), "Sai chiều dài dòng " + (i + 1) + " ở " + caseName);
            assertEquals(want.qty(), got.qty(), "Sai số lượng dòng " + (i + 1) + " ở " + caseName);
            assertEquals(want.angle(), got.angle(), "Sai góc cắt dòng " + (i + 1) + " ở " + caseName);
        }

        if (expected.glass() != null) {
            assertEquals(expected.glass().size(), actual.glass().size(),
                    "Số dòng kính không khớp ở " + caseName);
            for (int i = 0; i < expected.glass().size(); i++) {
                ExpectedGlass want = expected.glass().get(i);
                GlassLine got = actual.glass().get(i);
                assertEquals(want.code(), got.code(), "Sai mã kính dòng " + (i + 1) + " ở " + caseName);
                assertClose(want.width(), got.width(), "Sai rộng kính dòng " + (i + 1) + " ở " + caseName);
                assertClose(want.height(), got.height(), "Sai cao kính dòng " + (i + 1) + " ở " + caseName);
                assertEquals(want.qty(), got.qty(), "Sai SL kính dòng " + (i + 1) + " ở " + caseName);
                if (want.thickness() != null) {
                    assertNotNull(got.thickness(), "Thiếu độ dày kính dòng " + (i + 1) + " ở " + caseName);
                    assertClose(want.thickness(), got.thickness(), "Sai độ dày kính dòng " + (i + 1) + " ở " + caseName);
                }
            }
        }

        if (expected.panels() != null) {
            assertEquals(expected.panels().size(), actual.panels().size(),
                    "Số dòng panel không khớp ở " + caseName);
        }
        if (expected.accessories() != null) {
            assertEquals(expected.accessories().size(), actual.accessories().size(),
                    "Số dòng phụ kiện không khớp ở " + caseName);
            for (int i = 0; i < expected.accessories().size(); i++) {
                assertEquals(expected.accessories().get(i).code(), actual.accessories().get(i).code(),
                        "Sai mã phụ kiện dòng " + (i + 1) + " ở " + caseName);
                assertEquals(expected.accessories().get(i).qty(), actual.accessories().get(i).qty(),
                        "Sai SL phụ kiện dòng " + (i + 1) + " ở " + caseName);
            }
        }
    }

    private static void assertClose(double expected, double actual, String message) {
        BigDecimal diff = BigDecimal.valueOf(expected).subtract(BigDecimal.valueOf(actual)).abs();
        assertTrue(diff.compareTo(new BigDecimal("0.001")) <= 0,
                message + " (kỳ vọng " + expected + ", thực tế " + actual + ")");
    }

    private static String relativePath(Resource resource) {
        String description = resource.getDescription().replace('\\', '/');
        int index = description.indexOf(CASE_ROOT);
        if (index < 0) {
            return null;
        }
        int start = index + CASE_ROOT.length();
        int end = description.indexOf(']', start);
        return end < 0 ? description.substring(start) : description.substring(start, end).trim();
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record GoldenCase(String name, Map<String, Double> input, Expected expected) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Expected(List<ExpectedPart> parts, List<ExpectedGlass> glass,
                    List<ExpectedPanel> panels, List<ExpectedAccessory> accessories) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record ExpectedPart(String profile, double length, int qty, String angle) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record ExpectedGlass(String code, double width, double height, int qty, Double thickness) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record ExpectedPanel(String code, double width, double height, int qty, Double thickness) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record ExpectedAccessory(String code, int qty) {
    }
}
