package vn.bossgroup.boctach.catalog.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import vn.bossgroup.boctach.common.domain.AuditedEntity;

import java.math.BigDecimal;

@Entity
@Table(name = "panel_types")
@Getter
@Setter
public class PanelType extends AuditedEntity {

    @Column(nullable = false, unique = true, length = 100)
    private String code;

    @Column(nullable = false, length = 200)
    private String name;

    private BigDecimal thickness;

    @Column(length = 50)
    private String color;

    @Column(name = "price_per_m2")
    private BigDecimal pricePerM2;

    @Column(nullable = false)
    private boolean active = true;
}
