package vn.bossgroup.boctach.iam.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.iam.domain.Permission;

import java.util.Optional;
import java.util.UUID;

public interface PermissionRepository extends JpaRepository<Permission, UUID> {

    Optional<Permission> findByCode(String code);
}
