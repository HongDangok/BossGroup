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
@Table(name = "door_systems")
@Getter
@Setter
public class DoorSystem extends AuditedEntity {

    @Column(nullable = false)
    private UUID brandId;

    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @Column(nullable = false, length = 200)
    private String name;

    private BigDecimal aluminumThickness;

    private Integer cutAngle;

    private Integer barLengthMm;

    @Column(nullable = false)
    private boolean active = true;
}
