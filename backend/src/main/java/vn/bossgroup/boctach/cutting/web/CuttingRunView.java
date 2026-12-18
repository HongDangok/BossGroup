package vn.bossgroup.boctach.cutting.web;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record CuttingRunView(
        UUID id,
        Instant createdAt,
        int kerfMm,
        int newStockBars,
        int previousRemnantsUsed,
        int kerfLossMm,
        int scrapMm,
        int remnantsSaved,
        List<CutBarView> bars
) {
    public record CutBarView(
            String variantCode,
            String profileCode,
            String profileName,
            int initialLengthMm,
            int usedLengthMm,
            int kerfLossMm,
            int remnantLengthMm,
            UUID sourceRemnantId,
            List<CutPieceView> pieces
    ) {
    }

    public record CutPieceView(
            String ruleCode,
            String ruleName,
            String role,
            String angle,
            int lengthMm
    ) {
    }
}
