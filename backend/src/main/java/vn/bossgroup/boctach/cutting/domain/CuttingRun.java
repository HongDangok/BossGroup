package vn.bossgroup.boctach.cutting.domain;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import vn.bossgroup.boctach.common.domain.TenantEntity;

@Entity
@Table(name = "cutting_runs")
@Getter
@Setter
public class CuttingRun extends TenantEntity {

    @Column(nullable = false, length = 100)
    private String ownerUsername;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private JsonNode requestPayload;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private JsonNode resultPayload;
}
