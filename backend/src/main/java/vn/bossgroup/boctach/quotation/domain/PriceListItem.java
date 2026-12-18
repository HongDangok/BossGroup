package vn.bossgroup.boctach.quotation.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import vn.bossgroup.boctach.common.domain.TenantEntity;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "price_list_items")
@Getter
@Setter
public class PriceListItem extends TenantEntity {

    @Column(nullable = false)
    private UUID priceListId;

    @Column(nullable = false, length = 20)
    private String itemType;

    @Column(nullable = false, length = 100)
    private String itemCode;

    @Column(nullable = false, length = 20)
    private String unit;

    @Column(nullable = false)
    private BigDecimal unitPrice = BigDecimal.ZERO;
}
