package vn.bossgroup.boctach.takeoff.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.takeoff.domain.SystemOpeningRule;

import java.util.Optional;
import java.util.UUID;

public interface SystemOpeningRuleRepository extends JpaRepository<SystemOpeningRule, UUID> {

    Optional<SystemOpeningRule> findByVariantIdAndCategoryIdAndOpeningCode(
            UUID variantId, UUID categoryId, String openingCode);
}
