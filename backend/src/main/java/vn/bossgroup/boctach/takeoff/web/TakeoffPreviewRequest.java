package vn.bossgroup.boctach.takeoff.web;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record TakeoffPreviewRequest(
        @NotEmpty(message = "Cần ít nhất một dòng bóc tách")
        List<@Valid TakeoffLineRequest> lines
) {
}
