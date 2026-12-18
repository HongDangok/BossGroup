package vn.bossgroup.boctach.catalog.web;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.bossgroup.boctach.catalog.domain.Accessory;
import vn.bossgroup.boctach.catalog.domain.Brand;
import vn.bossgroup.boctach.catalog.domain.DoorSystem;
import vn.bossgroup.boctach.catalog.domain.GlassType;
import vn.bossgroup.boctach.catalog.domain.OpeningType;
import vn.bossgroup.boctach.catalog.domain.PanelType;
import vn.bossgroup.boctach.catalog.domain.ProductCategory;
import vn.bossgroup.boctach.catalog.domain.Profile;
import vn.bossgroup.boctach.catalog.domain.SystemVariant;
import vn.bossgroup.boctach.catalog.repository.AccessoryRepository;
import vn.bossgroup.boctach.catalog.repository.BrandRepository;
import vn.bossgroup.boctach.catalog.repository.DoorSystemRepository;
import vn.bossgroup.boctach.catalog.repository.GlassTypeRepository;
import vn.bossgroup.boctach.catalog.repository.OpeningTypeRepository;
import vn.bossgroup.boctach.catalog.repository.PanelTypeRepository;
import vn.bossgroup.boctach.catalog.repository.ProductCategoryRepository;
import vn.bossgroup.boctach.catalog.repository.ProfileRepository;
import vn.bossgroup.boctach.catalog.repository.SystemVariantRepository;
import vn.bossgroup.boctach.common.error.ApiException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/catalog")
@PreAuthorize("hasAuthority('catalog.read')")
public class CatalogController {

    private final BrandRepository brandRepository;
    private final DoorSystemRepository doorSystemRepository;
    private final SystemVariantRepository variantRepository;
    private final ProductCategoryRepository categoryRepository;
    private final OpeningTypeRepository openingTypeRepository;
    private final ProfileRepository profileRepository;
    private final GlassTypeRepository glassTypeRepository;
    private final PanelTypeRepository panelTypeRepository;
    private final AccessoryRepository accessoryRepository;

    public CatalogController(BrandRepository brandRepository,
                             DoorSystemRepository doorSystemRepository,
                             SystemVariantRepository variantRepository,
                             ProductCategoryRepository categoryRepository,
                             OpeningTypeRepository openingTypeRepository,
                             ProfileRepository profileRepository,
                             GlassTypeRepository glassTypeRepository,
                             PanelTypeRepository panelTypeRepository,
                             AccessoryRepository accessoryRepository) {
        this.brandRepository = brandRepository;
        this.doorSystemRepository = doorSystemRepository;
        this.variantRepository = variantRepository;
        this.categoryRepository = categoryRepository;
        this.openingTypeRepository = openingTypeRepository;
        this.profileRepository = profileRepository;
        this.glassTypeRepository = glassTypeRepository;
        this.panelTypeRepository = panelTypeRepository;
        this.accessoryRepository = accessoryRepository;
    }

    @GetMapping("/brands")
    public List<BrandView> brands() {
        return brandRepository.findAllByOrderBySortOrderAscCodeAsc().stream().map(BrandView::of).toList();
    }

    @GetMapping("/systems")
    public List<SystemView> systems(@RequestParam(required = false) String brandCode) {
        List<DoorSystem> systems = brandCode == null || brandCode.isBlank()
                ? doorSystemRepository.findAll()
                : brandRepository.findByCode(brandCode)
                        .map(brand -> doorSystemRepository.findByBrandIdOrderByCodeAsc(brand.getId()))
                        .orElse(List.of());
        return systems.stream().map(SystemView::of).toList();
    }

    @GetMapping("/variants")
    public List<VariantView> variants(@RequestParam(required = false) String brandCode) {
        List<SystemVariant> variants;
        if (brandCode == null || brandCode.isBlank()) {
            variants = variantRepository.findAllByOrderByRuleDirAsc();
        } else {
            variants = brandRepository.findByCode(brandCode)
                    .map(brand -> doorSystemRepository.findByBrandIdOrderByCodeAsc(brand.getId()).stream()
                            .flatMap(system -> variantRepository.findByDoorSystemIdOrderByCodeAsc(system.getId()).stream())
                            .toList())
                    .orElse(List.of());
        }
        return variants.stream().map(VariantView::of).toList();
    }

    @GetMapping("/categories")
    public List<CategoryView> categories() {
        return categoryRepository.findAllByOrderBySortOrderAsc().stream().map(CategoryView::of).toList();
    }

    @GetMapping("/variants/{variantCode}/openings")
    public List<OpeningView> openings(@PathVariable String variantCode) {
        SystemVariant variant = requireVariant(variantCode);
        Map<UUID, String> categoryCodes = categoryRepository.findAll().stream()
                .collect(Collectors.toMap(ProductCategory::getId, ProductCategory::getCode));
        return variantCategoryIds(variant).stream()
                .flatMap(categoryId -> openingTypeRepository
                        .findByVariantIdAndCategoryIdOrderByCodeAsc(variant.getId(), categoryId).stream())
                .map(opening -> OpeningView.of(opening, categoryCodes.get(opening.getCategoryId())))
                .toList();
    }

    @GetMapping("/variants/{variantCode}/profiles")
    public List<ProfileView> profiles(@PathVariable String variantCode) {
        SystemVariant variant = requireVariant(variantCode);
        return profileRepository.findByVariantIdOrderByCodeAsc(variant.getId()).stream()
                .map(ProfileView::of).toList();
    }

    @GetMapping("/glass-types")
    public List<GlassView> glassTypes() {
        return glassTypeRepository.findAllByOrderByCodeAsc().stream().map(GlassView::of).toList();
    }

    @GetMapping("/panel-types")
    public List<PanelView> panelTypes() {
        return panelTypeRepository.findAllByOrderByCodeAsc().stream().map(PanelView::of).toList();
    }

    @GetMapping("/accessories")
    public List<AccessoryView> accessories() {
        return accessoryRepository.findAllByOrderByCodeAsc().stream().map(AccessoryView::of).toList();
    }

    private SystemVariant requireVariant(String code) {
        return variantRepository.findByCode(code)
                .orElseThrow(() -> ApiException.notFound("VARIANT_NOT_FOUND", "Không tìm thấy hệ nhôm " + code));
    }

    private List<UUID> variantCategoryIds(SystemVariant variant) {
        return categoryRepository.findAll().stream()
                .map(ProductCategory::getId)
                .filter(id -> openingTypeRepository
                        .findByVariantIdAndCategoryIdOrderByCodeAsc(variant.getId(), id).size() > 0)
                .toList();
    }

    public record BrandView(UUID id, String code, String name, int sortOrder) {
        static BrandView of(Brand brand) {
            return new BrandView(brand.getId(), brand.getCode(), brand.getName(), brand.getSortOrder());
        }
    }

    public record SystemView(UUID id, UUID brandId, String code, String name,
                             Integer cutAngle, Integer barLengthMm) {
        static SystemView of(DoorSystem system) {
            return new SystemView(system.getId(), system.getBrandId(), system.getCode(), system.getName(),
                    system.getCutAngle(), system.getBarLengthMm());
        }
    }

    public record VariantView(UUID id, String code, String name, String ruleDir,
                              BigDecimal glassThickness) {
        static VariantView of(SystemVariant variant) {
            return new VariantView(variant.getId(), variant.getCode(), variant.getName(),
                    variant.getRuleDir(), variant.getGlassThickness());
        }
    }

    public record CategoryView(UUID id, String code, String name, String unitMode, int sortOrder) {
        static CategoryView of(ProductCategory category) {
            return new CategoryView(category.getId(), category.getCode(), category.getName(),
                    category.getUnitMode(), category.getSortOrder());
        }
    }

    public record OpeningView(UUID id, String code, String name, String ruleCode, String categoryCode) {
        static OpeningView of(OpeningType opening, String categoryCode) {
            return new OpeningView(opening.getId(), opening.getCode(), opening.getName(),
                    opening.getRuleCode(), categoryCode);
        }
    }

    public record ProfileView(String code, String name, String role,
                              BigDecimal weightPerM, BigDecimal pricePerM) {
        static ProfileView of(Profile profile) {
            return new ProfileView(profile.getCode(), profile.getName(), profile.getRole(),
                    profile.getWeightPerM(), profile.getPricePerM());
        }
    }

    public record GlassView(String code, String name, BigDecimal thickness, BigDecimal pricePerM2) {
        static GlassView of(GlassType glass) {
            return new GlassView(glass.getCode(), glass.getName(), glass.getThickness(), glass.getPricePerM2());
        }
    }

    public record PanelView(String code, String name, BigDecimal thickness, BigDecimal pricePerM2) {
        static PanelView of(PanelType panel) {
            return new PanelView(panel.getCode(), panel.getName(), panel.getThickness(), panel.getPricePerM2());
        }
    }

    public record AccessoryView(String code, String name, String accessoryGroup, String unit,
                                BigDecimal price) {
        static AccessoryView of(Accessory accessory) {
            return new AccessoryView(accessory.getCode(), accessory.getName(),
                    accessory.getAccessoryGroup(), accessory.getUnit(), accessory.getPrice());
        }
    }
}
