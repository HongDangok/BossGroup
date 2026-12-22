package vn.bossgroup.boctach.iam.service;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.bossgroup.boctach.common.config.AppProperties;
import vn.bossgroup.boctach.common.error.ApiException;
import vn.bossgroup.boctach.iam.domain.Permission;
import vn.bossgroup.boctach.iam.domain.RefreshToken;
import vn.bossgroup.boctach.iam.domain.Role;
import vn.bossgroup.boctach.iam.domain.Tenant;
import vn.bossgroup.boctach.iam.domain.UserAccount;
import vn.bossgroup.boctach.iam.repository.RefreshTokenRepository;
import vn.bossgroup.boctach.iam.repository.TenantRepository;
import vn.bossgroup.boctach.iam.repository.UserAccountRepository;
import vn.bossgroup.boctach.iam.security.JwtService;
import vn.bossgroup.boctach.iam.security.TokenHasher;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserAccountRepository userRepository;
    private final TenantRepository tenantRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final JwtService jwtService;
    private final int refreshTokenDays;

    public AuthService(AuthenticationManager authenticationManager,
                       UserAccountRepository userRepository,
                       TenantRepository tenantRepository,
                       RefreshTokenRepository refreshTokenRepository,
                       JwtService jwtService,
                       AppProperties properties) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.tenantRepository = tenantRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.jwtService = jwtService;
        this.refreshTokenDays = properties.security().refreshTokenDays();
    }

    public record UserSummary(
            UUID id,
            String username,
            String displayName,
            UUID tenantId,
            String tenantCode,
            Set<String> roles,
            Set<String> permissions
    ) {
    }

    public record AuthResponse(
            String tokenType,
            String accessToken,
            long expiresIn,
            String refreshToken,
            Instant refreshExpiresAt,
            UserSummary user
    ) {
    }

    private record Issued(AuthResponse response, UUID refreshTokenId) {
    }

    @Transactional
    public AuthResponse login(String username, String password, String userAgent, String ip) {
        try {
            authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(username, password));
        } catch (DisabledException ex) {
            throw accountBlockedError(username);
        }
        UserAccount user = userRepository.findByUsername(username)
                .orElseThrow(() -> ApiException.unauthorized("UNAUTHORIZED", "Sai tài khoản hoặc mật khẩu"));
        if (!user.isActive()) {
            throw ApiException.unauthorized("ACCOUNT_DISABLED", "Tài khoản đã bị khóa");
        }
        user.setLoginCount(user.getLoginCount() + 1);
        user.setLastLoginAt(Instant.now());
        Tenant tenant = requireTenant(user);
        return issue(user, tenant, userAgent, ip).response();
    }

    private ApiException accountBlockedError(String username) {
        boolean pending = userRepository.findByUsername(username)
                .map(UserAccount::isPendingApproval)
                .orElse(false);
        return pending
                ? ApiException.unauthorized("ACCOUNT_PENDING", "Tài khoản đang chờ quản trị viên phê duyệt")
                : ApiException.unauthorized("ACCOUNT_DISABLED", "Tài khoản đã bị khóa");
    }

    @Transactional
    public AuthResponse refresh(String rawRefreshToken, String userAgent, String ip) {
        String hash = TokenHasher.sha256(rawRefreshToken);
        RefreshToken existing = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> ApiException.unauthorized("REFRESH_TOKEN_INVALID", "Refresh token không hợp lệ"));
        if (!existing.usable(Instant.now())) {
            throw ApiException.unauthorized("REFRESH_TOKEN_EXPIRED", "Refresh token đã hết hạn hoặc bị thu hồi");
        }
        UserAccount user = userRepository.findById(existing.getUserId())
                .orElseThrow(() -> ApiException.unauthorized("REFRESH_TOKEN_INVALID", "Refresh token không hợp lệ"));
        if (!user.isActive()) {
            throw ApiException.unauthorized("ACCOUNT_DISABLED", "Tài khoản đã bị khóa");
        }
        Tenant tenant = requireTenant(user);

        Issued issued = issue(user, tenant, userAgent, ip);
        existing.setRevokedAt(Instant.now());
        existing.setReplacedByToken(issued.refreshTokenId());
        refreshTokenRepository.save(existing);
        return issued.response();
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        refreshTokenRepository.findByTokenHash(TokenHasher.sha256(rawRefreshToken))
                .filter(token -> token.getRevokedAt() == null)
                .ifPresent(token -> {
                    token.setRevokedAt(Instant.now());
                    refreshTokenRepository.save(token);
                });
    }

    private Issued issue(UserAccount user, Tenant tenant, String userAgent, String ip) {
        Instant expiresAt = Instant.now().plus(Duration.ofDays(refreshTokenDays)).truncatedTo(ChronoUnit.SECONDS);
        String rawRefreshToken = TokenHasher.newOpaqueToken();

        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setUserId(user.getId());
        refreshToken.setTokenHash(TokenHasher.sha256(rawRefreshToken));
        refreshToken.setExpiresAt(expiresAt);
        refreshToken.setUserAgent(truncate(userAgent, 400));
        refreshToken.setIp(truncate(ip, 64));
        refreshToken = refreshTokenRepository.save(refreshToken);

        JwtService.AccessToken accessToken = jwtService.createAccessToken(user, tenant);
        AuthResponse response = new AuthResponse("Bearer", accessToken.value(), accessToken.expiresInSeconds(),
                rawRefreshToken, expiresAt, summary(user, tenant));
        return new Issued(response, refreshToken.getId());
    }

    private Tenant requireTenant(UserAccount user) {
        Tenant tenant = tenantRepository.findById(user.getTenantId())
                .orElseThrow(() -> ApiException.unauthorized("TENANT_INVALID", "Không xác định được chi nhánh"));
        if (!tenant.isActive()) {
            throw ApiException.unauthorized("TENANT_DISABLED", "Chi nhánh đã ngừng hoạt động");
        }
        return tenant;
    }

    private static UserSummary summary(UserAccount user, Tenant tenant) {
        Set<String> roles = user.getRoles().stream().map(Role::getCode).collect(Collectors.toCollection(TreeSet::new));
        Set<String> permissions = user.getRoles().stream()
                .flatMap(role -> role.getPermissions().stream())
                .map(Permission::getCode)
                .collect(Collectors.toCollection(TreeSet::new));
        return new UserSummary(user.getId(), user.getUsername(), user.getDisplayName(),
                tenant.getId(), tenant.getCode(), roles, permissions);
    }

    private static String truncate(String value, int max) {
        if (value == null) {
            return null;
        }
        return value.length() <= max ? value : value.substring(0, max);
    }
}
