package vn.bossgroup.boctach.catalog.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.catalog.domain.Brand;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BrandRepository extends JpaRepository<Brand, UUID> {

    Optional<Brand> findByCode(String code);

    List<Brand> findAllByOrderBySortOrderAscCodeAsc();
}
