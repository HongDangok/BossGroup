package vn.bossgroup.boctach.common.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.transaction.annotation.EnableTransactionManagement;

/**
 * Đặt transaction interceptor ở order thấp hơn TenantRlsAspect để aspect chạy bên trong
 * transaction và set được app.tenant_id cho đúng connection.
 */
@Configuration
@EnableTransactionManagement(order = 0)
public class TransactionConfig {
}
