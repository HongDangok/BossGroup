package vn.bossgroup.boctach.cutting.web;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import vn.bossgroup.boctach.takeoff.web.TakeoffLineRequest;

import java.util.List;

public record CreateCuttingRunRequest(
        @NotEmpty(message = "Cần ít nhất một sản phẩm để tối ưu cắt")
        @Size(max = 100, message = "Tối đa 100 dòng sản phẩm")
        List<@Valid TakeoffLineRequest> lines
) {
}
