package vn.bossgroup.boctach.iam.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.iam.domain.Tenant;

import java.util.Optional;
import java.util.UUID;

public interface TenantRepository extends JpaRepository<Tenant, UUID> {

    Optional<Tenant> findByCode(String code);
}
