package vn.bossgroup.boctach.takeoff.web;

import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.bossgroup.boctach.common.error.ApiException;
import vn.bossgroup.boctach.takeoff.engine.TakeoffEngine;
import vn.bossgroup.boctach.takeoff.engine.TakeoffResult;
import vn.bossgroup.boctach.takeoff.rule.AccessorySpec;
import vn.bossgroup.boctach.takeoff.rule.GlassSpec;
import vn.bossgroup.boctach.takeoff.rule.LoadedRule;
import vn.bossgroup.boctach.takeoff.rule.PanelSpec;
import vn.bossgroup.boctach.takeoff.rule.PartSpec;
import vn.bossgroup.boctach.takeoff.rule.RuleRegistry;
import vn.bossgroup.boctach.takeoff.service.RuleSyncService;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/rules")
public class RuleController {

    private final RuleRegistry ruleRegistry;
    private final TakeoffEngine takeoffEngine;
    private final RuleSyncService ruleSyncService;

    public RuleController(RuleRegistry ruleRegistry, TakeoffEngine takeoffEngine,
                          RuleSyncService ruleSyncService) {
        this.ruleRegistry = ruleRegistry;
        this.takeoffEngine = takeoffEngine;
        this.ruleSyncService = ruleSyncService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('rule.read')")
    public List<RuleSummary> list() {
        return ruleRegistry.allRules().stream().map(RuleSummary::of).toList();
    }

    @GetMapping("/{code}")
    @PreAuthorize("hasAuthority('rule.read')")
    public RuleDetail get(@PathVariable String code) {
        LoadedRule rule = ruleRegistry.findByCode(code)
                .orElseThrow(() -> ApiException.notFound("RULE_NOT_FOUND", "Không tìm thấy rule " + code));
        var definition = rule.definition();
        return new RuleDetail(definition.code(), definition.name(), rule.key().variant(),
                rule.key().category(), rule.key().opening(), definition.version(),
                definition.effectiveFrom(), definition.ready(), rule.sourcePath(), rule.contentHash(),
                definition.params(), definition.derived(), definition.parts(), definition.glass(),
                definition.panels(), definition.accessories());
    }

    @PostMapping(path = "/{code}/test", consumes = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("hasAuthority('rule.read')")
    public TakeoffResult test(@PathVariable String code, @RequestBody Map<String, Double> input) {
        LoadedRule rule = ruleRegistry.findByCode(code)
                .orElseThrow(() -> ApiException.notFound("RULE_NOT_FOUND", "Không tìm thấy rule " + code));
        if (input == null || input.isEmpty()) {
            throw ApiException.badRequest("RULE_INPUT_INVALID", "Cần truyền W và H");
        }
        return takeoffEngine.evaluate(rule, input);
    }

    @PostMapping("/sync")
    @PreAuthorize("hasAnyAuthority('rule.sync', 'rule.write')")
    public RuleSyncService.SyncReport sync(@RequestParam(defaultValue = "false") boolean dryRun) {
        return ruleSyncService.sync(dryRun);
    }

    public record RuleSummary(String code, String name, String variant, String category, String opening,
                              Integer version, boolean ready, String sourcePath, String contentHash) {
        static RuleSummary of(LoadedRule rule) {
            var definition = rule.definition();
            return new RuleSummary(definition.code(), definition.name(), rule.key().variant(),
                    rule.key().category(), rule.key().opening(), definition.version(),
                    definition.ready(), rule.sourcePath(), rule.contentHash());
        }
    }

    public record RuleDetail(String code, String name, String variant, String category, String opening,
                             Integer version, LocalDate effectiveFrom, boolean ready, String sourcePath,
                             String contentHash, Map<String, Double> params, Map<String, String> derived,
                             List<PartSpec> parts, List<GlassSpec> glass, List<PanelSpec> panels,
                             List<AccessorySpec> accessories) {
    }
}
