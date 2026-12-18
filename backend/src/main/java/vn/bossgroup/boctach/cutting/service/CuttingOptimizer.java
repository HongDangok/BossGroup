package vn.bossgroup.boctach.cutting.service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.NavigableMap;
import java.util.TreeMap;
import java.util.UUID;

public final class CuttingOptimizer {

    public static final int KERF_MM = 10;

    public Plan optimize(List<CutPiece> pieces, Map<String, Integer> stockLengths,
                         List<RemnantStock> availableRemnants) {
        Map<MaterialKey, List<CutPiece>> piecesByMaterial = new TreeMap<>();
        for (CutPiece piece : pieces) {
            MaterialKey key = new MaterialKey(piece.variantCode(), piece.profileCode());
            piecesByMaterial.computeIfAbsent(key, ignored -> new ArrayList<>()).add(piece);
        }

        Map<MaterialKey, List<RemnantStock>> remnantsByMaterial = new HashMap<>();
        for (RemnantStock remnant : availableRemnants) {
            MaterialKey key = new MaterialKey(remnant.variantCode(), remnant.profileCode());
            remnantsByMaterial.computeIfAbsent(key, ignored -> new ArrayList<>()).add(remnant);
        }

        List<BarPlan> bars = new ArrayList<>();
        for (Map.Entry<MaterialKey, List<CutPiece>> entry : piecesByMaterial.entrySet()) {
            MaterialKey key = entry.getKey();
            Integer stockLength = stockLengths.get(key.variantCode());
            if (stockLength == null || stockLength <= KERF_MM) {
                throw new IllegalArgumentException("Không có chiều dài cây nhôm hợp lệ cho " + key.variantCode());
            }

            List<MutableBar> materialBars = new ArrayList<>();
            NavigableMap<Integer, List<MutableBar>> remnantBins = new TreeMap<>();
            NavigableMap<Integer, List<MutableBar>> stockBins = new TreeMap<>();
            remnantsByMaterial.getOrDefault(key, List.of()).stream()
                    .sorted(Comparator.comparingInt(RemnantStock::lengthMm))
                    .forEach(remnant -> {
                        MutableBar bar = MutableBar.fromRemnant(remnant);
                        materialBars.add(bar);
                        addToBins(remnantBins, bar);
                    });

            List<CutPiece> sortedPieces = entry.getValue().stream()
                    .sorted(Comparator.comparingInt(CutPiece::lengthMm).reversed()
                            .thenComparing(CutPiece::ruleCode,
                                    Comparator.nullsFirst(Comparator.naturalOrder()))
                            .thenComparing(CutPiece::role,
                                    Comparator.nullsFirst(Comparator.naturalOrder())))
                    .toList();

            for (CutPiece piece : sortedPieces) {
                int requiredLength = Math.addExact(piece.lengthMm(), KERF_MM);
                if (requiredLength > stockLength) {
                    throw new IllegalArgumentException("Chi tiết " + piece.profileCode() + " dài "
                            + piece.lengthMm() + " mm vượt chiều dài cây " + stockLength + " mm");
                }

                MutableBar selected = bestFit(remnantBins, requiredLength);
                if (selected == null) {
                    selected = bestFit(stockBins, requiredLength);
                }
                if (selected == null) {
                    selected = MutableBar.fromStock(key, piece.profileName(), stockLength);
                    materialBars.add(selected);
                }
                selected.add(piece);
                if (selected.remainingMm > KERF_MM) {
                    addToBins(selected.isExistingRemnant() ? remnantBins : stockBins, selected);
                }
            }

            for (MutableBar bar : materialBars) {
                if (!bar.pieces.isEmpty()) {
                    bars.add(bar.toPlan());
                }
            }
        }
        return new Plan(List.copyOf(bars));
    }

    private static MutableBar bestFit(NavigableMap<Integer, List<MutableBar>> bins, int requiredLength) {
        Map.Entry<Integer, List<MutableBar>> fit = bins.ceilingEntry(requiredLength);
        if (fit == null) {
            return null;
        }
        MutableBar bar = fit.getValue().remove(0);
        if (fit.getValue().isEmpty()) {
            bins.remove(fit.getKey());
        }
        return bar;
    }

    private static void addToBins(NavigableMap<Integer, List<MutableBar>> bins, MutableBar bar) {
        bins.computeIfAbsent(bar.remainingMm, ignored -> new ArrayList<>()).add(bar);
    }

    private record MaterialKey(String variantCode, String profileCode) implements Comparable<MaterialKey> {
        @Override
        public int compareTo(MaterialKey other) {
            int variantComparison = variantCode.compareTo(other.variantCode);
            return variantComparison != 0 ? variantComparison : profileCode.compareTo(other.profileCode);
        }
    }

    public record CutPiece(
            String variantCode,
            String profileCode,
            String profileName,
            String ruleCode,
            String ruleName,
            String role,
            String angle,
            int lengthMm
    ) {
    }

    public record RemnantStock(UUID id, String variantCode, String profileCode, int lengthMm) {
    }

    public record Plan(List<BarPlan> bars) {
    }

    public record BarPlan(
            String variantCode,
            String profileCode,
            String profileName,
            int initialLengthMm,
            int usedLengthMm,
            int kerfLossMm,
            int remnantLengthMm,
            UUID sourceRemnantId,
            List<CutPiece> pieces
    ) {
        public boolean fromExistingRemnant() {
            return sourceRemnantId != null;
        }
    }

    private static final class MutableBar {
        private final MaterialKey material;
        private String profileName;
        private final int initialLengthMm;
        private final UUID sourceRemnantId;
        private final List<CutPiece> pieces = new ArrayList<>();
        private int remainingMm;

        private MutableBar(MaterialKey material, String profileName, int initialLengthMm, UUID sourceRemnantId) {
            this.material = material;
            this.profileName = profileName;
            this.initialLengthMm = initialLengthMm;
            this.sourceRemnantId = sourceRemnantId;
            this.remainingMm = initialLengthMm;
        }

        private static MutableBar fromRemnant(RemnantStock remnant) {
            MaterialKey material = new MaterialKey(remnant.variantCode(), remnant.profileCode());
            return new MutableBar(material, remnant.profileCode(), remnant.lengthMm(), remnant.id());
        }

        private static MutableBar fromStock(MaterialKey material, String profileName, int stockLengthMm) {
            return new MutableBar(material, profileName, stockLengthMm, null);
        }

        private boolean isExistingRemnant() {
            return sourceRemnantId != null;
        }

        private void add(CutPiece piece) {
            if (pieces.isEmpty()) {
                profileName = piece.profileName();
            }
            pieces.add(piece);
            remainingMm -= piece.lengthMm() + KERF_MM;
        }

        private BarPlan toPlan() {
            int kerfLossMm = pieces.size() * KERF_MM;
            return new BarPlan(material.variantCode(), material.profileCode(), profileName,
                    initialLengthMm, initialLengthMm - remainingMm, kerfLossMm, remainingMm,
                    sourceRemnantId, List.copyOf(pieces));
        }
    }
}
