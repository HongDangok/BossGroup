package vn.bossgroup.boctach.cutting.service;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class CuttingOptimizerTest {

    private final CuttingOptimizer optimizer = new CuttingOptimizer();

    @Test
    void packsCutsFromDifferentProductsIntoTheSameStockBar() {
        CuttingOptimizer.Plan plan = optimizer.optimize(
                List.of(
                        piece("BWD123", 4000, "door-a"),
                        piece("BWD123", 1800, "door-b")),
                Map.of("xingfa/x93", 6000),
                List.of());

        assertEquals(1, plan.bars().size());
        assertEquals(2, plan.bars().get(0).pieces().size());
        assertEquals(180, plan.bars().get(0).remnantLengthMm());
    }

    @Test
    void usesSavedRemnantBeforeOpeningANewStockBar() {
        UUID remnantId = UUID.randomUUID();
        CuttingOptimizer.Plan plan = optimizer.optimize(
                List.of(piece("BWD123", 1800, "window-b")),
                Map.of("xingfa/x93", 6000),
                List.of(new CuttingOptimizer.RemnantStock(remnantId, "xingfa/x93", "BWD123", 2000)));

        assertEquals(1, plan.bars().size());
        assertEquals(remnantId, plan.bars().get(0).sourceRemnantId());
        assertEquals(190, plan.bars().get(0).remnantLengthMm());
    }

    @Test
    void keepsProfilesInSeparateBarsAndUsesEachSystemsStockLength() {
        CuttingOptimizer.Plan plan = optimizer.optimize(
                List.of(
                        piece("xingfa/x55", "BWD123", 3000, "door-a"),
                        piece("xingfa/x93", "BWD456", 2500, "window-b")),
                Map.of("xingfa/x55", 5970, "xingfa/x93", 6000),
                List.of());

        assertEquals(2, plan.bars().size());
        assertEquals(List.of("BWD123", "BWD456"),
                plan.bars().stream().map(CuttingOptimizer.BarPlan::profileCode).sorted().toList());
        assertEquals(5970, plan.bars().get(0).initialLengthMm());
        assertEquals(6000, plan.bars().get(1).initialLengthMm());
    }

    @Test
    void rejectsCutsThatCannotFitWithKerfIntoANewStockBar() {
        assertThrows(IllegalArgumentException.class, () -> optimizer.optimize(
                List.of(piece("BWD123", 5995, "door-a")),
                Map.of("xingfa/x93", 6000),
                List.of()));
    }

    private static CuttingOptimizer.CutPiece piece(String profile, int length, String rule) {
        return piece("xingfa/x93", profile, length, rule);
    }

    private static CuttingOptimizer.CutPiece piece(
            String variant, String profile, int length, String rule) {
        return new CuttingOptimizer.CutPiece(
                variant, profile, profile, rule, rule, "KHUNG_BAO", "90-90", length);
    }
}
