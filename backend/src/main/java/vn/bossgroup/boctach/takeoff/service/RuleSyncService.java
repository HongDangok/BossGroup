package vn.bossgroup.boctach.takeoff.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.bossgroup.boctach.catalog.domain.Brand;
import vn.bossgroup.boctach.catalog.domain.DoorSystem;
import vn.bossgroup.boctach.catalog.domain.OpeningType;
import vn.bossgroup.boctach.catalog.domain.ProductCategory;
import vn.bossgroup.boctach.catalog.domain.Profile;
import vn.bossgroup.boctach.catalog.domain.SystemVariant;
import vn.bossgroup.boctach.catalog.domain.VariantCategory;
import vn.bossgroup.boctach.catalog.repository.BrandRepository;
import vn.bossgroup.boctach.catalog.repository.DoorSystemRepository;
import vn.bossgroup.boctach.catalog.repository.OpeningTypeRepository;
import vn.bossgroup.boctach.catalog.repository.ProductCategoryRepository;
import vn.bossgroup.boctach.catalog.repository.ProfileRepository;
import vn.bossgroup.boctach.catalog.repository.SystemVariantRepository;
import vn.bossgroup.boctach.catalog.repository.VariantCategoryRepository;
import vn.bossgroup.boctach.takeoff.domain.SystemOpeningRule;
import vn.bossgroup.boctach.takeoff.repository.SystemOpeningRuleRepository;
import vn.bossgroup.boctach.takeoff.rule.BrandDefinition;
import vn.bossgroup.boctach.takeoff.rule.LoadedRule;
import vn.bossgroup.boctach.takeoff.rule.ProfileDefinition;
import vn.bossgroup.boctach.takeoff.rule.RuleRegistry;
import vn.bossgroup.boctach.takeoff.rule.SystemDefinition;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Đồng bộ rule YAML (nguồn chuẩn) vào danh mục và bảng system_opening_rules.
 * Rule không đổi hash thì bỏ qua, giữ nguyên dữ liệu đã duyệt.
 */
@Service
public class RuleSyncService {

    private static final Map<String, String> CATEGORY_NAMES = Map.of(
            "cua-di", "Cửa đi",
            "cua-so", "Cửa sổ",
            "vach-kinh-co-khung", "Vách kính có khung",
            "vach-kinh-khong-khung", "Vách kính không khung",
            "vach-nhom-khong-kinh", "Vách nhôm không kính");

    private final RuleRegistry ruleRegistry;
    private final BrandRepository brandRepository;
    private final DoorSystemRepository doorSystemRepository;
    private final SystemVariantRepository variantRepository;
    private final ProductCategoryRepository categoryRepository;
    private final VariantCategoryRepository variantCategoryRepository;
    private final OpeningTypeRepository openingTypeRepository;
    private final ProfileRepository profileRepository;
    private final SystemOpeningRuleRepository openingRuleRepository;
    private final ObjectMapper objectMapper;

    public RuleSyncService(RuleRegistry ruleRegistry,
                           BrandRepository brandRepository,
                           DoorSystemRepository doorSystemRepository,
                           SystemVariantRepository variantRepository,
                           ProductCategoryRepository categoryRepository,
                           VariantCategoryRepository variantCategoryRepository,
                           OpeningTypeRepository openingTypeRepository,
                           ProfileRepository profileRepository,
                           SystemOpeningRuleRepository openingRuleRepository,
                           ObjectMapper objectMapper) {
        this.ruleRegistry = ruleRegistry;
        this.brandRepository = brandRepository;
        this.doorSystemRepository = doorSystemRepository;
        this.variantRepository = variantRepository;
        this.categoryRepository = categoryRepository;
        this.variantCategoryRepository = variantCategoryRepository;
        this.openingTypeRepository = openingTypeRepository;
        this.profileRepository = profileRepository;
        this.openingRuleRepository = openingRuleRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public SyncReport sync(boolean dryRun) {
        List<String> created = new ArrayList<>();
        List<String> updated = new ArrayList<>();
        List<String> skipped = new ArrayList<>();

        Map<String, Brand> brands = new LinkedHashMap<>();
        for (Map.Entry<String, BrandDefinition> entry : ruleRegistry.brands().entrySet()) {
            Brand brand = upsertBrand(entry.getKey(), entry.getValue(), dryRun, created, updated, skipped);
            brands.put(entry.getKey(), brand);
        }

        Map<String, ProductCategory> categories = new LinkedHashMap<>();
        Map<String, SystemVariant> variants = new LinkedHashMap<>();
        for (Map.Entry<String, SystemDefinition> entry : ruleRegistry.systems().entrySet()) {
            String ruleDir = entry.getKey();
            String brandCode = ruleDir.contains("/") ? ruleDir.substring(0, ruleDir.indexOf('/')) : ruleDir;
            Brand brand = brands.get(brandCode);
            if (brand == null) {
                brand = upsertBrand(brandCode, null, dryRun, created, updated, skipped);
                brands.put(brandCode, brand);
            }
            String brandName = brand.getName() != null ? brand.getName() : brandCode;
            DoorSystem doorSystem = upsertDoorSystem(brandCode, brand, brandName, dryRun, created, updated);
            SystemVariant variant = upsertVariant(ruleDir, entry.getValue(), doorSystem,
                    dryRun, created, updated);
            variants.put(ruleDir, variant);
            syncCategories(variant, entry.getValue(), categories, dryRun, created, skipped);
            syncProfiles(variant, entry.getValue(), dryRun, created, updated);
        }

        int scanned = 0;
        for (LoadedRule rule : ruleRegistry.allRules()) {
            scanned++;
            SystemVariant variant = variants.get(rule.key().variant());
            if (variant == null) {
                skipped.add("rule " + rule.key().display() + " (thiếu hệ nhánh)");
                continue;
            }
            ProductCategory category = upsertCategory(rule.key().category(), categories,
                    dryRun, created, skipped);
            upsertVariantCategory(variant, category, dryRun, created, skipped);
            upsertOpening(variant, category, rule, dryRun, created, updated);
            upsertRule(variant, category, rule, dryRun, created, updated, skipped);
        }

        return new SyncReport(dryRun, scanned, List.copyOf(created), List.copyOf(updated), List.copyOf(skipped));
    }

    private Brand upsertBrand(String folderCode, BrandDefinition definition,
                              boolean dryRun, List<String> created, List<String> updated, List<String> skipped) {
        String code = definition != null && definition.code() != null ? definition.code() : folderCode;
        String name = definition != null && definition.name() != null ? definition.name() : folderCode;
        Brand brand = brandRepository.findByCode(code).orElse(null);
        if (brand == null) {
            brand = new Brand();
            brand.setCode(code);
            brand.setName(name);
            created.add("brand " + code);
            if (!dryRun) {
                brandRepository.save(brand);
            }
            return brand;
        }
        if (!Objects.equals(brand.getName(), name)) {
            brand.setName(name);
            updated.add("brand " + code);
            if (!dryRun) {
                brandRepository.save(brand);
            }
        } else {
            skipped.add("brand " + code);
        }
        return brand;
    }

    private DoorSystem upsertDoorSystem(String code, Brand brand, String brandName, boolean dryRun,
                                        List<String> created, List<String> updated) {
        DoorSystem system = doorSystemRepository.findByCode(code).orElse(null);
        if (system == null) {
            system = new DoorSystem();
            system.setCode(code);
            system.setName(brandName);
            system.setBrandId(brand.getId());
            created.add("door-system " + code);
            if (!dryRun) {
                doorSystemRepository.save(system);
            }
        } else if (system.getBrandId() == null && brand.getId() != null) {
            system.setBrandId(brand.getId());
            updated.add("door-system " + code);
            if (!dryRun) {
                doorSystemRepository.save(system);
            }
        }
        return system;
    }

    private SystemVariant upsertVariant(String ruleDir, SystemDefinition definition, DoorSystem doorSystem,
                                        boolean dryRun, List<String> created, List<String> updated) {
        SystemVariant variant = variantRepository.findByRuleDir(ruleDir).orElse(null);
        boolean isNew = variant == null;
        if (isNew) {
            variant = new SystemVariant();
            variant.setRuleDir(ruleDir);
            variant.setCode(definition.code() != null ? definition.code() : ruleDir.replace('/', '-'));
            created.add("variant " + ruleDir);
        }
        BigDecimal glassThickness = definition.glassThickness() == null
                ? null : BigDecimal.valueOf(definition.glassThickness());
        BigDecimal aluminumThickness = definition.aluminumThickness() == null
                ? null : BigDecimal.valueOf(definition.aluminumThickness());
        String name = definition.name() != null ? definition.name() : variant.getCode();
        boolean changed = isNew
                || !Objects.equals(variant.getName(), name)
                || !Objects.equals(variant.getDoorSystemId(), doorSystem.getId())
                || !Objects.equals(variant.getBarLengthMm(), definition.barLength())
                || !Objects.equals(variant.getCutAngle(), definition.cutAngle())
                || !decimalEquals(variant.getGlassThickness(), glassThickness)
                || !decimalEquals(variant.getAluminumThickness(), aluminumThickness);
        variant.setName(name);
        variant.setDoorSystemId(doorSystem.getId());
        variant.setBarLengthMm(definition.barLength());
        variant.setCutAngle(definition.cutAngle());
        variant.setGlassThickness(glassThickness);
        variant.setAluminumThickness(aluminumThickness);
        if (!isNew && changed) {
            updated.add("variant " + ruleDir);
        }
        if (changed && !dryRun) {
            variantRepository.save(variant);
        }
        return variant;
    }

    private void syncCategories(SystemVariant variant, SystemDefinition definition,
                                Map<String, ProductCategory> categories, boolean dryRun,
                                List<String> created, List<String> skipped) {
        for (Map.Entry<String, Boolean> entry : definition.categories().entrySet()) {
            if (!Boolean.TRUE.equals(entry.getValue())) {
                continue;
            }
            ProductCategory category = upsertCategory(entry.getKey(), categories, dryRun, created, skipped);
            upsertVariantCategory(variant, category, dryRun, created, skipped);
        }
    }

    private ProductCategory upsertCategory(String code, Map<String, ProductCategory> cache,
                                           boolean dryRun, List<String> created, List<String> skipped) {
        ProductCategory cached = cache.get(code);
        if (cached != null) {
            return cached;
        }
        ProductCategory category = categoryRepository.findByCode(code).orElse(null);
        if (category == null) {
            category = new ProductCategory();
            category.setCode(code);
            category.setName(CATEGORY_NAMES.getOrDefault(code, code));
            created.add("category " + code);
            if (!dryRun) {
                categoryRepository.save(category);
            }
        } else {
            skipped.add("category " + code);
        }
        cache.put(code, category);
        return category;
    }

    private void upsertVariantCategory(SystemVariant variant, ProductCategory category,
                                       boolean dryRun, List<String> created, List<String> skipped) {
        boolean known = variant.getId() != null && category.getId() != null
                && variantCategoryRepository
                .findByVariantIdAndCategoryId(variant.getId(), category.getId()).isPresent();
        if (known) {
            return;
        }
        VariantCategory link = new VariantCategory();
        link.setVariantId(variant.getId());
        link.setCategoryId(category.getId());
        link.setEnabled(true);
        created.add("variant-category " + variant.getRuleDir() + "/" + category.getCode());
        if (!dryRun && variant.getId() != null && category.getId() != null) {
            variantCategoryRepository.save(link);
        }
    }

    private void syncProfiles(SystemVariant variant, SystemDefinition definition, boolean dryRun,
                              List<String> created, List<String> updated) {
        for (ProfileDefinition item : definition.profiles()) {
            Profile profile = profileRepository.findByVariantIdAndCode(variant.getId(), item.code()).orElse(null);
            boolean isNew = profile == null;
            if (isNew) {
                profile = new Profile();
                profile.setVariantId(variant.getId());
                profile.setCode(item.code());
                created.add("profile " + item.code());
            }
            String name = item.name() != null ? item.name() : item.code();
            BigDecimal weight = item.weightPerM() == null ? null : BigDecimal.valueOf(item.weightPerM());
            BigDecimal price = item.pricePerM() == null ? null : BigDecimal.valueOf(item.pricePerM());
            boolean changed = isNew
                    || !Objects.equals(profile.getName(), name)
                    || !Objects.equals(profile.getRole(), item.role())
                    || !decimalEquals(profile.getWeightPerM(), weight)
                    || !decimalEquals(profile.getPricePerM(), price);
            profile.setName(name);
            profile.setRole(item.role());
            profile.setWeightPerM(weight);
            profile.setPricePerM(price);
            if (!isNew && changed) {
                updated.add("profile " + item.code());
            }
            if (changed && !dryRun) {
                profileRepository.save(profile);
            }
        }
    }

    private void upsertOpening(SystemVariant variant, ProductCategory category, LoadedRule rule,
                               boolean dryRun, List<String> created, List<String> updated) {
        OpeningType opening = openingTypeRepository
                .findByVariantIdAndCategoryIdAndCode(variant.getId(), category.getId(), rule.key().opening())
                .orElse(null);
        boolean isNew = opening == null;
        if (isNew) {
            opening = new OpeningType();
            opening.setVariantId(variant.getId());
            opening.setCategoryId(category.getId());
            opening.setCode(rule.key().opening());
            created.add("opening " + rule.key().display());
        }
        String name = rule.definition().name() != null ? rule.definition().name() : opening.getCode();
        boolean changed = isNew
                || !Objects.equals(opening.getName(), name)
                || !Objects.equals(opening.getRuleCode(), rule.definition().code())
                || !opening.isActive();
        opening.setName(name);
        opening.setRuleCode(rule.definition().code());
        opening.setActive(true);
        if (!isNew && changed) {
            updated.add("opening " + rule.key().display());
        }
        if (changed && !dryRun) {
            openingTypeRepository.save(opening);
        }
    }

    private void upsertRule(SystemVariant variant, ProductCategory category, LoadedRule rule,
                            boolean dryRun, List<String> created, List<String> updated, List<String> skipped) {
        SystemOpeningRule entity = openingRuleRepository
                .findByVariantIdAndCategoryIdAndOpeningCode(variant.getId(), category.getId(), rule.key().opening())
                .orElse(null);
        if (entity != null && rule.contentHash().equals(entity.getContentHash())) {
            skipped.add("rule " + rule.key().display());
            return;
        }
        boolean isNew = entity == null;
        if (isNew) {
            entity = new SystemOpeningRule();
            entity.setVariantId(variant.getId());
            entity.setCategoryId(category.getId());
            entity.setOpeningCode(rule.key().opening());
            created.add("rule " + rule.key().display());
        } else {
            updated.add("rule " + rule.key().display());
        }
        entity.setCode(rule.definition().code());
        entity.setName(rule.definition().name());
        entity.setRuleVersion(rule.definition().version() == null ? 1 : rule.definition().version());
        entity.setEffectiveFrom(rule.definition().effectiveFrom());
        entity.setContent(objectMapper.valueToTree(rule.definition()));
        entity.setContentHash(rule.contentHash());
        entity.setActive(true);
        entity.setSyncedAt(Instant.now());
        if (!dryRun) {
            openingRuleRepository.save(entity);
        }
    }

    private static boolean decimalEquals(BigDecimal left, BigDecimal right) {
        if (left == null || right == null) {
            return left == right;
        }
        return left.compareTo(right) == 0;
    }

    public record SyncReport(boolean dryRun, int rulesScanned, List<String> created,
                             List<String> updated, List<String> skipped) {
    }
}
