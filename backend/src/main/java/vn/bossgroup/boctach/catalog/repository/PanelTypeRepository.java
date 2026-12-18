package vn.bossgroup.boctach.catalog.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.catalog.domain.PanelType;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PanelTypeRepository extends JpaRepository<PanelType, UUID> {

    Optional<PanelType> findByCode(String code);

    List<PanelType> findAllByOrderByCodeAsc();
}
