package vn.bossgroup.boctach.iam.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.iam.domain.RefreshToken;

import java.util.Optional;
import java.util.UUID;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {

    Optional<RefreshToken> findByTokenHash(String tokenHash);
}
