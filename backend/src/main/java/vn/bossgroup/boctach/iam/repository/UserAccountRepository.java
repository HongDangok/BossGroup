package vn.bossgroup.boctach.iam.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.iam.domain.UserAccount;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserAccountRepository extends JpaRepository<UserAccount, UUID> {

    Optional<UserAccount> findByUsername(String username);

    Optional<UserAccount> findByIdAndTenantId(UUID id, UUID tenantId);

    List<UserAccount> findByTenantIdOrderByUsernameAsc(UUID tenantId);

    boolean existsByUsername(String username);
}
