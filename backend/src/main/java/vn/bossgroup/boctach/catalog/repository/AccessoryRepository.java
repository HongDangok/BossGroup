package vn.bossgroup.boctach.catalog.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.catalog.domain.Accessory;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AccessoryRepository extends JpaRepository<Accessory, UUID> {

    Optional<Accessory> findByCode(String code);

    List<Accessory> findAllByOrderByCodeAsc();
}
