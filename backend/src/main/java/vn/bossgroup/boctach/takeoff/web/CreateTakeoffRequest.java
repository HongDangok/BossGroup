package vn.bossgroup.boctach.takeoff.web;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreateTakeoffRequest(
        @NotBlank(message = "Thiếu tên bóc tách")
        @Size(max = 250)
        String title,
        @Size(max = 1000)
        String note,
        @NotEmpty(message = "Cần ít nhất một dòng bóc tách")
        List<@Valid TakeoffLineRequest> lines
) {
}
