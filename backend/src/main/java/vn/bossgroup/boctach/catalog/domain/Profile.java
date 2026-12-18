package vn.bossgroup.boctach.catalog.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import vn.bossgroup.boctach.common.domain.AuditedEntity;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "profiles")
@Getter
@Setter
public class Profile extends AuditedEntity {

    @Column(nullable = false)
    private UUID variantId;

    @Column(nullable = false, length = 100)
    private String code;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(length = 50)
    private String role;

    @Column(name = "weight_per_m")
    private BigDecimal weightPerM;

    @Column(name = "price_per_m")
    private BigDecimal pricePerM;

    @Column(length = 50)
    private String color;

    @Column(nullable = false)
    private boolean active = true;
}
