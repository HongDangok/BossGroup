package vn.bossgroup.boctach.takeoff.domain;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import vn.bossgroup.boctach.common.domain.AuditedEntity;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "system_opening_rules")
@Getter
@Setter
public class SystemOpeningRule extends AuditedEntity {

    @Column(nullable = false)
    private UUID variantId;

    @Column(nullable = false)
    private UUID categoryId;

    @Column(nullable = false, length = 80)
    private String openingCode;

    @Column(nullable = false, length = 80)
    private String code;

    @Column(nullable = false, length = 250)
    private String name;

    @Column(name = "rule_version", nullable = false)
    private int ruleVersion = 1;

    private LocalDate effectiveFrom;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private JsonNode content;

    @Column(nullable = false, length = 64)
    private String contentHash;

    @Column(nullable = false)
    private boolean active = true;

    private Instant syncedAt;
}
