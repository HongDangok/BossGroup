package vn.bossgroup.boctach.takeoff.web;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.bossgroup.boctach.common.web.PageResponse;
import vn.bossgroup.boctach.takeoff.service.TakeoffService;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/takeoffs")
@PreAuthorize("hasAuthority('takeoff.create')")
public class TakeoffController {

    private final TakeoffService takeoffService;

    public TakeoffController(TakeoffService takeoffService) {
        this.takeoffService = takeoffService;
    }

    @PostMapping("/preview")
    public List<TakeoffLineView> preview(@Valid @RequestBody TakeoffPreviewRequest request) {
        return takeoffService.preview(request.lines());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TakeoffDetail create(@Valid @RequestBody CreateTakeoffRequest request) {
        return takeoffService.create(request);
    }

    @GetMapping
    public PageResponse<TakeoffService.TakeoffSummary> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return takeoffService.list(page, Math.min(Math.max(size, 1), 100));
    }

    @GetMapping("/{id}")
    public TakeoffDetail get(@PathVariable UUID id) {
        return takeoffService.get(id);
    }
}
