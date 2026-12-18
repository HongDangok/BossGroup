package vn.bossgroup.boctach.quotation.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.quotation.domain.Quotation;

import java.util.Optional;
import java.util.UUID;

public interface QuotationRepository extends JpaRepository<Quotation, UUID> {

    Optional<Quotation> findByIdAndTenantId(UUID id, UUID tenantId);

    Optional<Quotation> findByTenantIdAndCode(UUID tenantId, String code);

    Page<Quotation> findByTenantId(UUID tenantId, Pageable pageable);
}
