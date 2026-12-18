package vn.bossgroup.boctach.quotation.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.quotation.domain.PriceListItem;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PriceListItemRepository extends JpaRepository<PriceListItem, UUID> {

    List<PriceListItem> findByPriceListId(UUID priceListId);

    Optional<PriceListItem> findByPriceListIdAndItemTypeAndItemCode(
            UUID priceListId, String itemType, String itemCode);
}
