package vn.bossgroup.boctach.quotation.domain;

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
import java.time.LocalDate;

@Entity
@Table(name = "quotations")
@Getter
@Setter
public class Quotation extends TenantEntity {

    @Column(nullable = false, length = 40)
    private String code;

    @Column(nullable = false, length = 250)
    private String customerName;

    @Column(length = 50)
    private String customerPhone;

    @Column(length = 500)
    private String customerAddress;

    @Column(nullable = false, length = 20)
    private String status = "DRAFT";

    @Column(nullable = false)
    private BigDecimal vatRate = BigDecimal.ZERO;

    @Column(nullable = false)
    private BigDecimal discountPercent = BigDecimal.ZERO;

    @Column(nullable = false)
    private BigDecimal subtotal = BigDecimal.ZERO;

    @Column(nullable = false)
    private BigDecimal discountAmount = BigDecimal.ZERO;

    @Column(nullable = false)
    private BigDecimal vatAmount = BigDecimal.ZERO;

    @Column(nullable = false)
    private BigDecimal totalAmount = BigDecimal.ZERO;

    private LocalDate validUntil;

    @Column(length = 2000)
    private String notes;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode snapshot;
}
