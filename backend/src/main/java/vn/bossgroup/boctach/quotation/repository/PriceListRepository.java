package vn.bossgroup.boctach.quotation.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.quotation.domain.PriceList;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PriceListRepository extends JpaRepository<PriceList, UUID> {

    List<PriceList> findByTenantIdOrderByEffectiveFromDesc(UUID tenantId);

    List<PriceList> findByTenantIdAndActiveTrueOrderByEffectiveFromDesc(UUID tenantId);

    Optional<PriceList> findByTenantIdAndCode(UUID tenantId, String code);
}
