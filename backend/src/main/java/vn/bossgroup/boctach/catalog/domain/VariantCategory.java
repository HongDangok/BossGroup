package vn.bossgroup.boctach.catalog.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import vn.bossgroup.boctach.common.domain.AuditedEntity;

import java.util.UUID;

@Entity
@Table(name = "variant_categories")
@Getter
@Setter
public class VariantCategory extends AuditedEntity {

    @Column(nullable = false)
    private UUID variantId;

    @Column(nullable = false)
    private UUID categoryId;

    @Column(nullable = false)
    private boolean enabled = true;
}
