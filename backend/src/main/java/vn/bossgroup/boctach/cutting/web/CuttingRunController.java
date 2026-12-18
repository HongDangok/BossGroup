package vn.bossgroup.boctach.cutting.web;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.bossgroup.boctach.cutting.service.CuttingRunService;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/cutting-runs")
@PreAuthorize("hasAuthority('takeoff.create')")
public class CuttingRunController {

    private final CuttingRunService cuttingRunService;

    public CuttingRunController(CuttingRunService cuttingRunService) {
        this.cuttingRunService = cuttingRunService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CuttingRunView create(@Valid @RequestBody CreateCuttingRunRequest request) {
        return cuttingRunService.create(request);
    }

    @GetMapping
    public List<CuttingRunView> list() {
        return cuttingRunService.listRuns();
    }

    @GetMapping("/remnants")
    public List<AluminumRemnantView> remnants() {
        return cuttingRunService.listRemnants();
    }

    @GetMapping("/{id}")
    public CuttingRunView get(@PathVariable UUID id) {
        return cuttingRunService.getRun(id);
    }
}
