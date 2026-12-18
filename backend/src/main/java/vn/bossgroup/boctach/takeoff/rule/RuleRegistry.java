package vn.bossgroup.boctach.takeoff.rule;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.core.io.support.ResourcePatternResolver;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;

/**
 * Nạp toàn bộ rule YAML trong classpath:rules — file là nguồn chuẩn duy nhất.
 * Cây thư mục: rules/&lt;brand&gt;/&lt;variant&gt;/&lt;category&gt;/&lt;opening&gt;.yaml
 */
@Component
public class RuleRegistry {

    private static final Logger log = LoggerFactory.getLogger(RuleRegistry.class);
    private static final String RULES_ROOT = "/rules/";

    private final Map<RuleKey, LoadedRule> rules;
    private final Map<String, LoadedRule> rulesByCode;
    private final Map<String, SystemDefinition> systems;
    private final Map<String, BrandDefinition> brands;

    public RuleRegistry() {
        this(new PathMatchingResourcePatternResolver());
    }

    public RuleRegistry(ResourcePatternResolver resolver) {
        Map<RuleKey, LoadedRule> loadedRules = new LinkedHashMap<>();
        Map<String, LoadedRule> loadedByCode = new LinkedHashMap<>();
        Map<String, SystemDefinition> loadedSystems = new TreeMap<>();
        Map<String, BrandDefinition> loadedBrands = new TreeMap<>();

        Resource[] resources;
        try {
            resources = resolver.getResources("classpath*:rules/**/*.yaml");
        } catch (IOException ex) {
            throw new IllegalStateException("Không quét được thư mục rule", ex);
        }
        Arrays.sort(resources, Comparator.comparing(Resource::getDescription));

        for (Resource resource : resources) {
            String relative = relativePath(resource);
            if (relative == null) {
                continue;
            }
            String[] parts = relative.split("/");
            String fileName = parts[parts.length - 1];

            if (relative.startsWith("_schema/")) {
                continue;
            }

            byte[] bytes;
            try (InputStream in = resource.getInputStream()) {
                bytes = in.readAllBytes();
            } catch (IOException ex) {
                throw new IllegalStateException("Không đọc được rule " + relative, ex);
            }

            if (parts.length == 2 && fileName.equals("_brand.yaml")) {
                BrandDefinition brand = read(bytes, BrandDefinition.class, relative);
                loadedBrands.put(parts[0], brand);
            } else if (parts.length == 3 && fileName.equals("system.yaml")) {
                SystemDefinition system = read(bytes, SystemDefinition.class, relative);
                String variant = parts[0] + "/" + parts[1];
                loadedSystems.put(variant, system);
            } else if (parts.length == 4 && !fileName.startsWith("_")) {
                RuleDefinition definition = read(bytes, RuleDefinition.class, relative);
                String variant = parts[0] + "/" + parts[1];
                String category = parts[2];
                String opening = fileName.substring(0, fileName.length() - ".yaml".length());
                validateFolderMapping(definition, variant, category, opening, relative);
                RuleKey key = new RuleKey(variant, category, opening);
                LoadedRule loaded = new LoadedRule(key, definition, "rules/" + relative, sha256(bytes));
                LoadedRule previous = loadedRules.putIfAbsent(key, loaded);
                if (previous != null) {
                    throw new IllegalStateException("Rule trùng khoá " + key.display() + ": "
                            + previous.sourcePath() + " và " + loaded.sourcePath());
                }
                loadedByCode.put(definition.code(), loaded);
            }
        }

        for (LoadedRule rule : loadedRules.values()) {
            if (!loadedSystems.containsKey(rule.key().variant())) {
                throw new IllegalStateException("Thiếu system.yaml cho hệ nhánh " + rule.key().variant()
                        + " (rule " + rule.sourcePath() + ")");
            }
        }

        this.rules = new TreeMap<>(Comparator.comparing(RuleKey::variant)
                .thenComparing(RuleKey::category)
                .thenComparing(RuleKey::opening));
        this.rules.putAll(loadedRules);
        this.rulesByCode = loadedByCode;
        this.systems = loadedSystems;
        this.brands = loadedBrands;

        long ready = loadedRules.values().stream().filter(r -> r.definition().ready()).count();
        log.info("Đã nạp {} rule ({} rule đủ BOM), {} hệ nhánh, {} dòng sản phẩm",
                loadedRules.size(), ready, loadedSystems.size(), loadedBrands.size());
    }

    public Collection<LoadedRule> allRules() {
        return rules.values();
    }

    public List<LoadedRule> rulesOfVariant(String variant) {
        List<LoadedRule> result = new ArrayList<>();
        for (LoadedRule rule : rules.values()) {
            if (rule.key().variant().equals(variant)) {
                result.add(rule);
            }
        }
        return result;
    }

    public Optional<LoadedRule> find(RuleKey key) {
        return Optional.ofNullable(rules.get(key));
    }

    public LoadedRule require(RuleKey key) {
        LoadedRule rule = rules.get(key);
        if (rule == null) {
            throw new IllegalStateException("Không tìm thấy rule " + key.display());
        }
        return rule;
    }

    public Optional<LoadedRule> findByCode(String code) {
        return Optional.ofNullable(rulesByCode.get(code));
    }

    public Map<String, SystemDefinition> systems() {
        return Map.copyOf(systems);
    }

    public Optional<SystemDefinition> system(String variant) {
        return Optional.ofNullable(systems.get(variant));
    }

    public Map<String, BrandDefinition> brands() {
        return Map.copyOf(brands);
    }

    private static String relativePath(Resource resource) {
        String description = resource.getDescription().replace('\\', '/');
        int index = description.indexOf(RULES_ROOT);
        if (index < 0) {
            return null;
        }
        int start = index + RULES_ROOT.length();
        int end = description.indexOf(']', start);
        return end < 0 ? description.substring(start) : description.substring(start, end).trim();
    }

    private static void validateFolderMapping(RuleDefinition definition, String variant,
                                              String category, String opening, String relative) {
        if (!variant.equals(definition.system())) {
            throw new IllegalStateException("Rule " + relative + " khai báo system '" + definition.system()
                    + "' nhưng nằm trong thư mục " + variant);
        }
        if (!category.equals(definition.category())) {
            throw new IllegalStateException("Rule " + relative + " khai báo category '" + definition.category()
                    + "' nhưng nằm trong thư mục " + category);
        }
        if (!opening.equals(definition.opening())) {
            throw new IllegalStateException("Rule " + relative + " khai báo opening '" + definition.opening()
                    + "' nhưng tên file là " + opening);
        }
    }

    private static <T> T read(byte[] bytes, Class<T> type, String relative) {
        try {
            return RuleYaml.mapper().readValue(bytes, type);
        } catch (IOException ex) {
            throw new IllegalStateException("YAML không hợp lệ: " + relative, ex);
        }
    }

    private static String sha256(byte[] bytes) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(bytes));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
