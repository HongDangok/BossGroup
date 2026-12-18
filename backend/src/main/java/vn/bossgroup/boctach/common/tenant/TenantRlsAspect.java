package vn.bossgroup.boctach.common.tenant;

import jakarta.persistence.EntityManager;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Set app.tenant_id cho transaction hiện tại (RLS). Phải chạy bên trong transaction
 * nên TransactionConfig đặt transaction advisor ở order 0, aspect này ở order 1.
 */
@Aspect
@Component
@Order(1)
public class TenantRlsAspect {

    private final EntityManager entityManager;

    public TenantRlsAspect(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    @Around("@annotation(org.springframework.transaction.annotation.Transactional) "
            + "&& within(@org.springframework.stereotype.Service *)")
    public Object bindTenant(ProceedingJoinPoint joinPoint) throws Throwable {
        TenantContext.tenantId().ifPresent(this::setTenant);
        return joinPoint.proceed();
    }

    private void setTenant(UUID tenantId) {
        entityManager.createNativeQuery("select set_config('app.tenant_id', :tenantId, true)")
                .setParameter("tenantId", tenantId.toString())
                .getSingleResult();
    }
}
