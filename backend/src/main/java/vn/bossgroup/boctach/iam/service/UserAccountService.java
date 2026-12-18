package vn.bossgroup.boctach.iam.service;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.dao.DataIntegrityViolationException;
import vn.bossgroup.boctach.common.error.ApiException;
import vn.bossgroup.boctach.common.tenant.TenantContext;
import vn.bossgroup.boctach.iam.domain.Role;
import vn.bossgroup.boctach.iam.domain.UserAccount;
import vn.bossgroup.boctach.iam.repository.RoleRepository;
import vn.bossgroup.boctach.iam.repository.UserAccountRepository;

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

    private final UserAccountRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    public UserAccountService(UserAccountRepository userRepository,
                              RoleRepository roleRepository,
                              PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public record AccountView(
            UUID id,
            String username,
            String displayName,
            String email,
            boolean active,
            Set<String> roles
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

    private AccountView view(UserAccount account) {
        Set<String> roles = account.getRoles().stream()
                .map(Role::getCode)
                .collect(Collectors.toCollection(java.util.TreeSet::new));
        return new AccountView(account.getId(), account.getUsername(), account.getDisplayName(),
                account.getEmail(), account.isActive(), roles);
    }

    private static String blankToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
