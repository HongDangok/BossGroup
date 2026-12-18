package vn.bossgroup.boctach.cutting.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.cutting.domain.AluminumRemnant;

import java.util.List;
import java.util.UUID;

public interface AluminumRemnantRepository extends JpaRepository<AluminumRemnant, UUID> {

    List<AluminumRemnant> findByTenantIdAndOwnerUsernameOrderByVariantCodeAscProfileCodeAscLengthMmAsc(
            UUID tenantId, String ownerUsername);
}
