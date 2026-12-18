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
@Table(name = "system_variants")
@Getter
@Setter
public class SystemVariant extends AuditedEntity {

    @Column(nullable = false)
    private UUID doorSystemId;

    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(nullable = false, unique = true, length = 100)
    private String ruleDir;

    private Integer barLengthMm;

    private Integer cutAngle;

    private BigDecimal glassThickness;

    private BigDecimal aluminumThickness;

    @Column(nullable = false)
    private boolean active = true;
}
