package vn.bossgroup.boctach.iam.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import vn.bossgroup.boctach.common.domain.AuditedEntity;

@Entity
@Table(name = "tenants")
@Getter
@Setter
public class Tenant extends AuditedEntity {

    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(nullable = false, length = 20)
    private String kind;

    @Column(length = 50)
    private String dealerLevel;

    @Column(nullable = false)
    private boolean active = true;
}
