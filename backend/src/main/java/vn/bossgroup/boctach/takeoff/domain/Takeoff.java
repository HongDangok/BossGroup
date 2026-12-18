package vn.bossgroup.boctach.takeoff.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import vn.bossgroup.boctach.common.domain.TenantEntity;

@Entity
@Table(name = "takeoffs")
@Getter
@Setter
public class Takeoff extends TenantEntity {

    @Column(nullable = false, length = 40)
    private String code;

    @Column(nullable = false, length = 250)
    private String title;

    @Column(nullable = false, length = 20)
    private String status = "DRAFT";

    @Column(length = 1000)
    private String note;
}
