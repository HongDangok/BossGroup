package vn.bossgroup.boctach.quotation.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.quotation.domain.QuotationItem;

import java.util.List;
import java.util.UUID;

public interface QuotationItemRepository extends JpaRepository<QuotationItem, UUID> {

    List<QuotationItem> findByQuotationIdOrderByLineNoAsc(UUID quotationId);
}
