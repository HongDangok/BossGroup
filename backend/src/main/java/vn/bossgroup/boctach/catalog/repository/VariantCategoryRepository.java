package vn.bossgroup.boctach.catalog.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.catalog.domain.VariantCategory;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface VariantCategoryRepository extends JpaRepository<VariantCategory, UUID> {

    List<VariantCategory> findByVariantId(UUID variantId);

    Optional<VariantCategory> findByVariantIdAndCategoryId(UUID variantId, UUID categoryId);
}
