package com.ngser.workshop.bo.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import java.util.List;

@Getter
@Setter
@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private Jwt jwt = new Jwt();
    private Qr qr = new Qr();
    private Minio minio = new Minio();
    private Cors cors = new Cors();
    private Seed seed = new Seed();

    @Getter
    @Setter
    public static class Jwt {
        private long accessTokenExpirationMs = 3_600_000L;
        private long refreshTokenExpirationMs = 604_800_000L;
        private String accessCookieName = "ACCESS_TOKEN";
        private String refreshCookieName = "REFRESH_TOKEN";
    }

    @Getter
    @Setter
    public static class Qr {
        private String hmacSecret;
        private int expirationDays = 30;
    }

    @Getter
    @Setter
    public static class Minio {
        private String endpoint;
        private String accessKey;
        private String secretKey;
        private String bucket;
        private boolean secure;
    }

    @Getter
    @Setter
    public static class Cors {
        private List<String> allowedOrigins = List.of("http://localhost:4200");
    }

    @Getter
    @Setter
    public static class Seed {
        private SuperAdmin superAdmin = new SuperAdmin();

        @Getter
        @Setter
        public static class SuperAdmin {
            private String email;
            private String password;
        }
    }
}
