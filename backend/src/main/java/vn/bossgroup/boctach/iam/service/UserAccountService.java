package vn.bossgroup.boctach.iam.service;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.dao.DataIntegrityViolationException;
import vn.bossgroup.boctach.common.error.ApiException;
import vn.bossgroup.boctach.common.tenant.TenantContext;
import vn.bossgroup.boctach.iam.domain.Role;
import vn.bossgroup.boctach.iam.domain.Tenant;
import vn.bossgroup.boctach.iam.domain.UserAccount;
import vn.bossgroup.boctach.iam.repository.RoleRepository;
import vn.bossgroup.boctach.iam.repository.TenantRepository;
import vn.bossgroup.boctach.iam.repository.UserAccountRepository;

import java.time.Instant;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class UserAccountService {

    private static final Set<String> STAFF_ROLE_CODES = Set.of(
            "SALES", "TECHNICAL", "FACTORY", "WAREHOUSE", "ACCOUNTANT");
    private static final String PUBLIC_TENANT_CODE = "HQ";
    private static final String DEFAULT_ROLE_CODE = "SALES";

    private final UserAccountRepository userRepository;
    private final RoleRepository roleRepository;
    private final TenantRepository tenantRepository;
    private final PasswordEncoder passwordEncoder;

    public UserAccountService(UserAccountRepository userRepository,
                              RoleRepository roleRepository,
                              TenantRepository tenantRepository,
                              PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.tenantRepository = tenantRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public record AccountView(
            UUID id,
            String username,
            String displayName,
            String email,
            boolean active,
            boolean pendingApproval,
            Set<String> roles,
            int loginCount,
            Instant lastLoginAt
    ) {
    }

    public record RoleView(String code, String name) {
    }

    public record CreateAccountRequest(
            String username,
            String displayName,
            String email,
            String password,
            Set<String> roleCodes
    ) {
    }

    public record RegisterRequest(
            String username,
            String displayName,
            String email,
            String password
    ) {
    }

    public List<AccountView> list() {
        UUID tenantId = TenantContext.requireTenantId();
        return userRepository.findByTenantIdOrderByUsernameAsc(tenantId).stream()
                .map(this::view)
                .toList();
    }

    public List<RoleView> staffRoles() {
        return roleRepository.findByCodeIn(STAFF_ROLE_CODES).stream()
                .sorted(Comparator.comparing(Role::getName))
                .map(role -> new RoleView(role.getCode(), role.getName()))
                .toList();
    }

    @Transactional
    public AccountView create(CreateAccountRequest request) {
        String username = request.username().trim();
        if (userRepository.existsByUsername(username)) {
            throw ApiException.conflict("USERNAME_EXISTS", "Tên đăng nhập đã tồn tại");
        }

        Set<String> requestedRoles = request.roleCodes().stream()
                .map(String::trim)
                .filter(role -> !role.isBlank())
                .collect(Collectors.toSet());
        if (requestedRoles.isEmpty() || !STAFF_ROLE_CODES.containsAll(requestedRoles)) {
            throw ApiException.badRequest("ROLE_INVALID", "Vai trò nhân viên không hợp lệ");
        }

        Set<Role> roles = new HashSet<>(roleRepository.findByCodeIn(requestedRoles));
        if (roles.size() != requestedRoles.size()) {
            throw ApiException.badRequest("ROLE_INVALID", "Vai trò nhân viên không hợp lệ");
        }

        UserAccount account = new UserAccount();
        account.setTenantId(TenantContext.requireTenantId());
        account.setUsername(username);
        account.setDisplayName(request.displayName().trim());
        account.setEmail(blankToNull(request.email()));
        account.setPasswordHash(passwordEncoder.encode(request.password()));
        account.setActive(true);
        account.setMustChangePassword(false);
        account.setRoles(roles);
        try {
            return view(userRepository.saveAndFlush(account));
        } catch (DataIntegrityViolationException ex) {
            throw ApiException.conflict("USERNAME_EXISTS", "Tên đăng nhập đã tồn tại");
        }
    }

    /** Đăng ký công khai từ màn hình đăng nhập: vai trò Kinh doanh, chờ admin duyệt. */
    @Transactional
    public AccountView register(RegisterRequest request) {
        String username = request.username().trim();
        if (userRepository.existsByUsername(username)) {
            throw ApiException.conflict("USERNAME_EXISTS", "Tên đăng nhập đã tồn tại");
        }

        Tenant tenant = tenantRepository.findByCode(PUBLIC_TENANT_CODE)
                .orElseThrow(() -> new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "TENANT_MISSING",
                        "Không tìm thấy chi nhánh mặc định"));
        if (!tenant.isActive()) {
            throw ApiException.badRequest("TENANT_DISABLED", "Hệ thống hiện không nhận đăng ký");
        }
        Role salesRole = roleRepository.findByCode(DEFAULT_ROLE_CODE)
                .orElseThrow(() -> new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "ROLE_MISSING",
                        "Không tìm thấy vai trò mặc định"));

        UserAccount account = new UserAccount();
        account.setTenantId(tenant.getId());
        account.setUsername(username);
        account.setDisplayName(request.displayName().trim());
        account.setEmail(blankToNull(request.email()));
        account.setPasswordHash(passwordEncoder.encode(request.password()));
        account.setActive(false);
        account.setPendingApproval(true);
        account.setMustChangePassword(false);
        account.setRoles(Set.of(salesRole));
        try {
            return view(userRepository.saveAndFlush(account));
        } catch (DataIntegrityViolationException ex) {
            throw ApiException.conflict("USERNAME_EXISTS", "Tên đăng nhập đã tồn tại");
        }
    }

    @Transactional
    public AccountView approve(UUID accountId) {
        UUID tenantId = TenantContext.requireTenantId();
        UserAccount account = userRepository.findByIdAndTenantId(accountId, tenantId)
                .orElseThrow(() -> ApiException.notFound("ACCOUNT_NOT_FOUND", "Không tìm thấy tài khoản"));
        if (!account.isPendingApproval()) {
            throw ApiException.badRequest("ACCOUNT_NOT_PENDING", "Tài khoản không ở trạng thái chờ duyệt");
        }
        account.setPendingApproval(false);
        account.setActive(true);
        return view(userRepository.saveAndFlush(account));
    }

    @Transactional
    public AccountView lock(UUID accountId) {
        UserAccount account = requireAccount(accountId);
        if (account.isPendingApproval()) {
            throw ApiException.badRequest("ACCOUNT_PENDING", "Tài khoản đang chờ duyệt, không thể khóa");
        }
        if (!account.isActive()) {
            throw ApiException.badRequest("ACCOUNT_ALREADY_LOCKED", "Tài khoản đã bị khóa trước đó");
        }
        TenantContext.username()
                .filter(username -> username.equals(account.getUsername()))
                .ifPresent(username -> {
                    throw ApiException.badRequest("SELF_LOCK_FORBIDDEN", "Không thể tự khóa tài khoản của chính bạn");
                });
        account.setActive(false);
        return view(userRepository.saveAndFlush(account));
    }

    @Transactional
    public AccountView unlock(UUID accountId) {
        UserAccount account = requireAccount(accountId);
        if (account.isPendingApproval()) {
            throw ApiException.badRequest("ACCOUNT_PENDING", "Tài khoản đang chờ duyệt, hãy dùng chức năng Duyệt");
        }
        if (account.isActive()) {
            throw ApiException.badRequest("ACCOUNT_ACTIVE", "Tài khoản đang hoạt động bình thường");
        }
        account.setActive(true);
        return view(userRepository.saveAndFlush(account));
    }

    private UserAccount requireAccount(UUID accountId) {
        UUID tenantId = TenantContext.requireTenantId();
        return userRepository.findByIdAndTenantId(accountId, tenantId)
                .orElseThrow(() -> ApiException.notFound("ACCOUNT_NOT_FOUND", "Không tìm thấy tài khoản"));
    }

    private AccountView view(UserAccount account) {
        Set<String> roles = account.getRoles().stream()
                .map(Role::getCode)
                .collect(Collectors.toCollection(java.util.TreeSet::new));
        return new AccountView(account.getId(), account.getUsername(), account.getDisplayName(),
                account.getEmail(), account.isActive(), account.isPendingApproval(), roles,
                account.getLoginCount(), account.getLastLoginAt());
    }

    private static String blankToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
