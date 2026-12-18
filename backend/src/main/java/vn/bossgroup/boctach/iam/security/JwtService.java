package vn.bossgroup.boctach.iam.security;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.stereotype.Service;
import vn.bossgroup.boctach.common.config.AppProperties;
import vn.bossgroup.boctach.iam.domain.Permission;
import vn.bossgroup.boctach.iam.domain.Role;
import vn.bossgroup.boctach.iam.domain.Tenant;
import vn.bossgroup.boctach.iam.domain.UserAccount;

import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;

@Service
public class JwtService {

    private final JwtEncoder encoder;
    private final JwtDecoder decoder;
    private final int accessTokenMinutes;

    public JwtService(AppProperties properties) {
        AppProperties.Security security = properties.security();
        String secret = security.jwtSecret();
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("APP_JWT_SECRET phải dài ít nhất 32 byte");
        }
        SecretKeySpec key = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        this.encoder = new NimbusJwtEncoder(new ImmutableSecret<>(key));
        this.decoder = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
        this.accessTokenMinutes = security.accessTokenMinutes();
    }

    public record AccessToken(String value, long expiresInSeconds) {
    }

    public AccessToken createAccessToken(UserAccount user, Tenant tenant) {
        Instant now = Instant.now();
        Duration ttl = Duration.ofMinutes(accessTokenMinutes);
        Instant expiresAt = now.plus(ttl);

        List<String> authorities = List.copyOf(collectAuthorities(user));
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("boctach")
                .issuedAt(now)
                .expiresAt(expiresAt)
                .subject(user.getId().toString())
                .claim("username", user.getUsername())
                .claim("tenantId", tenant.getId().toString())
                .claim("tenantCode", tenant.getCode())
                .claim("authorities", authorities)
                .build();
        String token = encoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        return new AccessToken(token, ttl.toSeconds());
    }

    public JwtPrincipal parse(String token) {
        Jwt jwt = decoder.decode(token);
        List<String> authorities = jwt.getClaimAsStringList("authorities");
        return new JwtPrincipal(
                UUID.fromString(jwt.getSubject()),
                jwt.getClaimAsString("username"),
                UUID.fromString(jwt.getClaimAsString("tenantId")),
                jwt.getClaimAsString("tenantCode"),
                authorities == null ? Set.of() : Set.copyOf(authorities));
    }

    public static Set<String> collectAuthorities(UserAccount user) {
        Set<String> authorities = new TreeSet<>();
        for (Role role : user.getRoles()) {
            authorities.add("ROLE_" + role.getCode());
            for (Permission permission : role.getPermissions()) {
                authorities.add(permission.getCode());
            }
        }
        return new LinkedHashSet<>(authorities);
    }
}
