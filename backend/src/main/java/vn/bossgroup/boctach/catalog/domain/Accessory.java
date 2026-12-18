package vn.bossgroup.boctach.catalog.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import vn.bossgroup.boctach.common.domain.AuditedEntity;

import java.math.BigDecimal;

@Entity
@Table(name = "accessories")
@Getter
@Setter
public class Accessory extends AuditedEntity {

    @Column(nullable = false, unique = true, length = 100)
    private String code;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(nullable = false, length = 30)
    private String accessoryGroup = "ALUMINUM";

    @Column(nullable = false, length = 20)
    private String unit = "cái";

    private BigDecimal price;

    @Column(nullable = false)
    private boolean active = true;
}
