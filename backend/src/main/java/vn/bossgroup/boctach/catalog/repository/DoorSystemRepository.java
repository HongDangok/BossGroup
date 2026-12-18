package vn.bossgroup.boctach.catalog.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.catalog.domain.DoorSystem;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DoorSystemRepository extends JpaRepository<DoorSystem, UUID> {

    Optional<DoorSystem> findByCode(String code);

    List<DoorSystem> findByBrandIdOrderByCodeAsc(UUID brandId);
}
