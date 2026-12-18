package vn.bossgroup.boctach.iam.security;

import java.util.Set;
import java.util.UUID;

public record JwtPrincipal(
        UUID userId,
        String username,
        UUID tenantId,
        String tenantCode,
        Set<String> authorities
) {
}
