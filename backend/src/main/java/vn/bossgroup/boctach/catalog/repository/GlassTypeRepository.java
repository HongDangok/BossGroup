package vn.bossgroup.boctach.catalog.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.catalog.domain.GlassType;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface GlassTypeRepository extends JpaRepository<GlassType, UUID> {

    Optional<GlassType> findByCode(String code);

    List<GlassType> findAllByOrderByCodeAsc();
}
