package vn.bossgroup.boctach.takeoff.domain;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import vn.bossgroup.boctach.common.domain.TenantEntity;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "takeoff_items")
@Getter
@Setter
public class TakeoffItem extends TenantEntity {

    @Column(nullable = false)
    private UUID takeoffId;

    @Column(nullable = false)
    private int lineNo;

    @Column(nullable = false, length = 100)
    private String variant;

    @Column(nullable = false, length = 50)
    private String category;

    @Column(nullable = false, length = 80)
    private String opening;

    @Column(nullable = false)
    private BigDecimal quantity = BigDecimal.ONE;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private JsonNode input;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private JsonNode result;

    @Column(nullable = false)
    private BigDecimal unitCost = BigDecimal.ZERO;
}
