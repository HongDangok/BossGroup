package vn.bossgroup.boctach.catalog.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import vn.bossgroup.boctach.common.domain.AuditedEntity;

import java.util.UUID;

@Entity
@Table(name = "opening_types")
@Getter
@Setter
public class OpeningType extends AuditedEntity {

    @Column(nullable = false)
    private UUID variantId;

    @Column(nullable = false)
    private UUID categoryId;

    @Column(nullable = false, length = 80)
    private String code;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(length = 80)
    private String ruleCode;

    @Column(nullable = false)
    private boolean active = true;
}
