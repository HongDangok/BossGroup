package vn.bossgroup.boctach.catalog.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.catalog.domain.SystemVariant;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SystemVariantRepository extends JpaRepository<SystemVariant, UUID> {

    Optional<SystemVariant> findByRuleDir(String ruleDir);

    Optional<SystemVariant> findByCode(String code);

    List<SystemVariant> findAllByOrderByRuleDirAsc();

    List<SystemVariant> findByDoorSystemIdOrderByCodeAsc(UUID doorSystemId);
}
