package vn.bossgroup.boctach.cutting.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.cutting.domain.CuttingRun;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CuttingRunRepository extends JpaRepository<CuttingRun, UUID> {

    List<CuttingRun> findByTenantIdAndOwnerUsernameOrderByCreatedAtDesc(UUID tenantId, String ownerUsername);

    Optional<CuttingRun> findByIdAndTenantIdAndOwnerUsername(UUID id, UUID tenantId, String ownerUsername);
}
