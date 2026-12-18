package vn.bossgroup.boctach.iam.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.iam.domain.AuditLog;

import java.util.UUID;

public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {
}
