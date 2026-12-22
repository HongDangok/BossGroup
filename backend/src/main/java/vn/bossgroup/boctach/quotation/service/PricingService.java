package vn.bossgroup.boctach.quotation.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.bossgroup.boctach.catalog.domain.Profile;
import vn.bossgroup.boctach.catalog.repository.ProfileRepository;
import vn.bossgroup.boctach.catalog.repository.SystemVariantRepository;
import vn.bossgroup.boctach.common.tenant.TenantContext;
import vn.bossgroup.boctach.quotation.domain.PriceList;
import vn.bossgroup.boctach.quotation.domain.PriceListItem;
import vn.bossgroup.boctach.quotation.repository.PriceListItemRepository;
import vn.bossgroup.boctach.quotation.repository.PriceListRepository;
import vn.bossgroup.boctach.takeoff.engine.TakeoffResult;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class PricingService {

    private static final BigDecimal MM_PER_M = BigDecimal.valueOf(1000);

    private final PriceListRepository priceListRepository;
    private final PriceListItemRepository priceListItemRepository;
    private final SystemVariantRepository variantRepository;
    private final ProfileRepository profileRepository;

    public PricingService(PriceListRepository priceListRepository,
                          PriceListItemRepository priceListItemRepository,
                          SystemVariantRepository variantRepository,
                          ProfileRepository profileRepository) {
        this.priceListRepository = priceListRepository;
        this.priceListItemRepository = priceListItemRepository;
        this.variantRepository = variantRepository;
        this.profileRepository = profileRepository;
    }

    public PricedBom price(TakeoffResult result) {
        UUID tenantId = TenantContext.requireTenantId();
        Optional<PriceList> active = findEffectivePriceList(tenantId);
        if (active.isEmpty()) {
            return PricedBom.empty(null, List.of("Chưa có bảng giá hiệu lực cho đơn vị này"));
        }
        PriceList priceList = active.get();
        Map<String, PriceListItem> items = new LinkedHashMap<>();
        for (PriceListItem item : priceListItemRepository.findByPriceListId(priceList.getId())) {
            items.put(item.getItemType() + "|" + item.getItemCode(), item);
        }

        List<PricedBom.PricedComponent> components = new ArrayList<>();
        Set<String> warnings = new LinkedHashSet<>();

        // Giá nhôm theo Kg: quy đổi chiều dài thành khối lượng qua weight_per_m của profile theo hệ
        Map<String, java.math.BigDecimal> profileWeights = new LinkedHashMap<>();
        if (result.variant() != null && !result.variant().isBlank()) {
            variantRepository.findByRuleDir(result.variant()).ifPresent(variant -> {
                for (Profile profile : profileRepository.findByVariantIdOrderByCodeAsc(variant.getId())) {
                    profileWeights.put(profile.getCode(), profile.getWeightPerM());
                }
            });
        }

        for (var part : result.parts()) {
            BigDecimal meters = BigDecimal.valueOf(part.length())
                    .divide(MM_PER_M, 4, RoundingMode.HALF_UP)
                    .multiply(BigDecimal.valueOf(part.qty()));
            BigDecimal weight = part.profile() == null ? null : profileWeights.get(part.profile());
            if (weight == null || weight.signum() <= 0) {
                warnings.add("Thiếu khối lượng (kg/m) của profile " + part.profile());
                components.add(component(items, "PROFILE", part.profile(), part.name(), "m", meters, warnings));
            } else {
                BigDecimal kg = meters.multiply(weight).setScale(4, RoundingMode.HALF_UP);
                components.add(component(items, "PROFILE", part.profile(), part.name(), "kg", kg, warnings));
            }
        }
        for (var glass : result.glass()) {
            BigDecimal area = BigDecimal.valueOf(glass.areaM2()).multiply(BigDecimal.valueOf(glass.qty()));
            components.add(component(items, "GLASS", glass.code(), glass.code(), "m2", area, warnings));
        }
        for (var panel : result.panels()) {
            BigDecimal area = BigDecimal.valueOf(panel.areaM2()).multiply(BigDecimal.valueOf(panel.qty()));
            components.add(component(items, "PANEL", panel.code(), panel.code(), "m2", area, warnings));
        }
        for (var accessory : result.accessories()) {
            String unit = accessory.unit() == null || accessory.unit().isBlank() ? "cái" : accessory.unit();
            components.add(component(items, "ACCESSORY", accessory.code(), accessory.name(), unit,
                    BigDecimal.valueOf(accessory.qty()), warnings));
        }

        BigDecimal total = components.stream()
                .map(PricedBom.PricedComponent::amount)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
        return new PricedBom(priceList.getCode(), components, total, List.copyOf(warnings));
    }

    private PricedBom.PricedComponent component(Map<String, PriceListItem> items, String type, String code,
                                                String name, String unit, BigDecimal quantity,
                                                Set<String> warnings) {
        PriceListItem item = items.get(type + "|" + code);
        if (item == null) {
            warnings.add("Thiếu giá " + type + " " + code);
            return new PricedBom.PricedComponent(type, code, name, unit,
                    scale(quantity), BigDecimal.ZERO, BigDecimal.ZERO);
        }
        BigDecimal unitPrice = item.getUnitPrice() == null ? BigDecimal.ZERO : item.getUnitPrice();
        BigDecimal amount = unitPrice.multiply(quantity).setScale(2, RoundingMode.HALF_UP);
        return new PricedBom.PricedComponent(type, code, name,
                item.getUnit() == null || item.getUnit().isBlank() ? unit : item.getUnit(),
                scale(quantity), unitPrice, amount);
    }

    private Optional<PriceList> findEffectivePriceList(UUID tenantId) {
        LocalDate today = LocalDate.now();
        return priceListRepository.findByTenantIdAndActiveTrueOrderByEffectiveFromDesc(tenantId).stream()
                .filter(list -> list.getEffectiveFrom() != null && !list.getEffectiveFrom().isAfter(today))
                .filter(list -> list.getEffectiveTo() == null || !list.getEffectiveTo().isBefore(today))
                .filter(list -> list.getDealerLevel() == null || list.getDealerLevel().isBlank())
                .findFirst();
    }

    private static BigDecimal scale(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }
}
