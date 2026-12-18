package vn.bossgroup.boctach.common.tenant;

import java.util.Optional;
import java.util.UUID;

public final class TenantContext {

    private static final ThreadLocal<Actor> HOLDER = new ThreadLocal<>();

    private TenantContext() {
    }

    public record Actor(UUID tenantId, String tenantCode, String username) {
    }

    public static void set(UUID tenantId, String tenantCode, String username) {
        HOLDER.set(new Actor(tenantId, tenantCode, username));
    }

    public static Optional<Actor> current() {
        return Optional.ofNullable(HOLDER.get());
    }

    public static UUID requireTenantId() {
        Actor actor = HOLDER.get();
        if (actor == null || actor.tenantId() == null) {
            throw new IllegalStateException("Không có tenant trong ngữ cảnh yêu cầu");
        }
        return actor.tenantId();
    }

    public static Optional<UUID> tenantId() {
        Actor actor = HOLDER.get();
        return actor == null ? Optional.empty() : Optional.ofNullable(actor.tenantId());
    }

    public static Optional<String> username() {
        Actor actor = HOLDER.get();
        return actor == null ? Optional.empty() : Optional.ofNullable(actor.username());
    }

    public static void clear() {
        HOLDER.remove();
    }
}
