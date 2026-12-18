package vn.bossgroup.boctach.takeoff.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import vn.bossgroup.boctach.catalog.repository.SystemVariantRepository;

/**
 * Lần chạy đầu (danh mục trống) tự đồng bộ rule YAML vào DB để API danh mục có dữ liệu.
 */
@Component
public class RuleCatalogBootstrapRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(RuleCatalogBootstrapRunner.class);

    private final SystemVariantRepository variantRepository;
    private final RuleSyncService ruleSyncService;

    public RuleCatalogBootstrapRunner(SystemVariantRepository variantRepository,
                                      RuleSyncService ruleSyncService) {
        this.variantRepository = variantRepository;
        this.ruleSyncService = ruleSyncService;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            if (variantRepository.count() > 0) {
                return;
            }
            RuleSyncService.SyncReport report = ruleSyncService.sync(false);
            log.info("Đồng bộ rule lần đầu: {} rule, tạo mới {}, cập nhật {}, bỏ qua {}",
                    report.rulesScanned(), report.created().size(), report.updated().size(),
                    report.skipped().size());
        } catch (RuntimeException ex) {
            log.warn("Không đồng bộ được rule vào danh mục lúc khởi động: {}", ex.getMessage());
        }
    }
}
