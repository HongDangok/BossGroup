package vn.bossgroup.boctach.iam.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import vn.bossgroup.boctach.common.tenant.TenantContext;
import vn.bossgroup.boctach.iam.domain.AuditLog;
import vn.bossgroup.boctach.iam.repository.AuditLogRepository;

import java.time.Instant;

@Service
public class AuditService {

    private static final Logger log = LoggerFactory.getLogger(AuditService.class);

    private final AuditLogRepository auditLogRepository;
    private final ObjectMapper objectMapper;

    public AuditService(AuditLogRepository auditLogRepository, ObjectMapper objectMapper) {
        this.auditLogRepository = auditLogRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public void record(String action, String entityType, Object entityId, Object oldValue, Object newValue) {
        AuditLog entry = new AuditLog();
        TenantContext.tenantId().ifPresent(entry::setTenantId);
        TenantContext.username().ifPresent(entry::setActor);
        entry.setAction(action);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId == null ? null : entityId.toString());
        entry.setOldValue(oldValue == null ? null : objectMapper.valueToTree(oldValue));
        entry.setNewValue(newValue == null ? null : objectMapper.valueToTree(newValue));
        entry.setOccurredAt(Instant.now());
        ServletRequestAttributes attributes =
                (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        if (attributes != null) {
            HttpServletRequest request = attributes.getRequest();
            entry.setIp(request.getRemoteAddr());
            String userAgent = request.getHeader("User-Agent");
            entry.setUserAgent(userAgent != null && userAgent.length() > 400
                    ? userAgent.substring(0, 400) : userAgent);
        }
        auditLogRepository.save(entry);
        log.debug("audit {} {} {}", action, entityType, entry.getEntityId());
    }
}
