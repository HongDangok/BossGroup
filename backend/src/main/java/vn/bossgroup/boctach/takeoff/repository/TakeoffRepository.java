package vn.bossgroup.boctach.takeoff.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.takeoff.domain.Takeoff;

import java.util.Optional;
import java.util.UUID;

public interface TakeoffRepository extends JpaRepository<Takeoff, UUID> {

    Optional<Takeoff> findByIdAndTenantIdAndCreatedBy(UUID id, UUID tenantId, String createdBy);

    Optional<Takeoff> findByTenantIdAndCode(UUID tenantId, String code);

    Page<Takeoff> findByTenantIdAndCreatedBy(UUID tenantId, String createdBy, Pageable pageable);
}
