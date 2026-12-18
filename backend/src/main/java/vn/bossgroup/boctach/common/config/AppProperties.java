package vn.bossgroup.boctach.common.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.math.BigDecimal;
import java.util.List;

@ConfigurationProperties(prefix = "app")
public record AppProperties(Security security, Cors cors, Bootstrap bootstrap, Pricing pricing) {

    public AppProperties {
        security = security == null ? new Security(null, 15, 14) : security;
        cors = cors == null ? new Cors(List.of("http://localhost:3000")) : cors;
        bootstrap = bootstrap == null ? new Bootstrap("admin", null) : bootstrap;
        pricing = pricing == null ? new Pricing(new BigDecimal("0.08")) : pricing;
    }

    public record Security(String jwtSecret, int accessTokenMinutes, int refreshTokenDays) {
        public Security {
            accessTokenMinutes = accessTokenMinutes <= 0 ? 15 : accessTokenMinutes;
            refreshTokenDays = refreshTokenDays <= 0 ? 14 : refreshTokenDays;
        }
    }

    public record Cors(List<String> allowedOrigins) {
        public Cors {
            allowedOrigins = allowedOrigins == null || allowedOrigins.isEmpty()
                    ? List.of("http://localhost:3000") : allowedOrigins;
        }
    }

    public record Bootstrap(String adminUsername, String adminPassword) {
        public Bootstrap {
            adminUsername = adminUsername == null || adminUsername.isBlank() ? "admin" : adminUsername;
        }
    }

    public record Pricing(BigDecimal defaultVatRate) {
        public Pricing {
            defaultVatRate = defaultVatRate == null ? new BigDecimal("0.08") : defaultVatRate;
        }
    }
}
