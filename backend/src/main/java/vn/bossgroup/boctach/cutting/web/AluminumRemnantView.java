package vn.bossgroup.boctach.cutting.web;

import java.time.Instant;
import java.util.UUID;

public record AluminumRemnantView(
        UUID id,
        String variantCode,
        String profileCode,
        int lengthMm,
        Instant createdAt
) {
}
