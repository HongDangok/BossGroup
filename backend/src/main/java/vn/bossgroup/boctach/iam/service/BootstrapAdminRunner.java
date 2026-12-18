package vn.bossgroup.boctach.iam.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.bossgroup.boctach.common.config.AppProperties;
import vn.bossgroup.boctach.iam.domain.Role;
import vn.bossgroup.boctach.iam.domain.Tenant;
import vn.bossgroup.boctach.iam.domain.UserAccount;
import vn.bossgroup.boctach.iam.repository.RoleRepository;
import vn.bossgroup.boctach.iam.repository.TenantRepository;
import vn.bossgroup.boctach.iam.repository.UserAccountRepository;

@Component
@Order(Ordered.LOWEST_PRECEDENCE)
public class BootstrapAdminRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(BootstrapAdminRunner.class);
    private static final String DEV_DEFAULT_PASSWORD = "Admin@12345";

    private final UserAccountRepository userRepository;
    private final TenantRepository tenantRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties properties;
    private final Environment environment;

    public BootstrapAdminRunner(UserAccountRepository userRepository,
                                TenantRepository tenantRepository,
                                RoleRepository roleRepository,
                                PasswordEncoder passwordEncoder,
                                AppProperties properties,
                                Environment environment) {
        this.userRepository = userRepository;
        this.tenantRepository = tenantRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.properties = properties;
        this.environment = environment;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        String username = properties.bootstrap().adminUsername();
        if (userRepository.existsByUsername(username)) {
            return;
        }
        Tenant hq = tenantRepository.findByCode("HQ").orElse(null);
        if (hq == null) {
            log.warn("Chưa có tenant HQ, bỏ qua tạo tài khoản admin");
            return;
        }
        boolean dev = environment.acceptsProfiles(Profiles.of("dev"));
        String password = properties.bootstrap().adminPassword();
        if (password == null || password.isBlank()) {
            if (!dev) {
                log.warn("Chưa cấu hình APP_ADMIN_PASSWORD — bỏ qua tạo tài khoản admin");
                return;
            }
            password = DEV_DEFAULT_PASSWORD;
            log.warn("Đang tạo admin dev với mật khẩu mặc định; đặt APP_ADMIN_PASSWORD khi triển khai thật");
        }
        Role adminRole = roleRepository.findByCode("ADMIN").orElse(null);
        if (adminRole == null) {
            log.warn("Chưa có role ADMIN, bỏ qua tạo tài khoản admin");
            return;
        }

        UserAccount admin = new UserAccount();
        admin.setTenantId(hq.getId());
        admin.setUsername(username);
        admin.setDisplayName("Quản trị hệ thống");
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setActive(true);
        admin.getRoles().add(adminRole);
        userRepository.save(admin);
        log.info("Đã tạo tài khoản admin '{}' thuộc tenant {}", username, hq.getCode());
    }
}
