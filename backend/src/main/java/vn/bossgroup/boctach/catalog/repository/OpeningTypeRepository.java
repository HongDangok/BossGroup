package vn.bossgroup.boctach.catalog.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.catalog.domain.OpeningType;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface OpeningTypeRepository extends JpaRepository<OpeningType, UUID> {

    List<OpeningType> findByVariantIdAndCategoryIdOrderByCodeAsc(UUID variantId, UUID categoryId);

    Optional<OpeningType> findByVariantIdAndCategoryIdAndCode(UUID variantId, UUID categoryId, String code);
}
