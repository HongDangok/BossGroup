package vn.bossgroup.boctach.quotation.web;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import vn.bossgroup.boctach.takeoff.web.TakeoffLineRequest;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record CreateQuotationRequest(
        @NotBlank(message = "Thiếu tên khách hàng")
        @Size(max = 250)
        String customerName,
        @Size(max = 50)
        String customerPhone,
        @Size(max = 500)
        String customerAddress,
        @DecimalMin(value = "0", message = "VAT không hợp lệ")
        @DecimalMax(value = "0.2", message = "VAT không hợp lệ")
        BigDecimal vatRate,
        @DecimalMin(value = "0", message = "Chiết khấu không hợp lệ")
        @DecimalMax(value = "100", message = "Chiết khấu không hợp lệ")
        BigDecimal discountPercent,
        LocalDate validUntil,
        @Size(max = 2000)
        String notes,
        @NotEmpty(message = "Cần ít nhất một dòng báo giá")
        List<@Valid TakeoffLineRequest> lines
) {
}
