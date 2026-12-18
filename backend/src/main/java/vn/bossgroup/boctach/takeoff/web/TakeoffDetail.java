package vn.bossgroup.boctach.takeoff.web;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record TakeoffDetail(
        UUID id,
        String code,
        String title,
        String status,
        String note,
        Instant createdAt,
        List<TakeoffLineView> lines
) {
}
