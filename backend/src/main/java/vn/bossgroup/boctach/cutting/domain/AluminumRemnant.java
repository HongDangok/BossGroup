package vn.bossgroup.boctach.cutting.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import vn.bossgroup.boctach.common.domain.TenantEntity;

import java.util.UUID;

@Entity
@Table(name = "aluminum_remnants")
@Getter
@Setter
public class AluminumRemnant extends TenantEntity {

    @Column(nullable = false, length = 100)
    private String ownerUsername;

    @Column(nullable = false, length = 100)
    private String variantCode;

    @Column(nullable = false, length = 100)
    private String profileCode;

    @Column(nullable = false)
    private int lengthMm;

    @Column
    private UUID sourceRunId;
}
