package com.ngser.workshop.bo.security;

import com.ngser.workshop.bo.config.AppProperties;
import com.ngser.workshop.bo.domain.enums.UserRole;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Date;
import java.util.Map;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class JwtTokenProvider {

    private static final String CLAIM_ROLE = "role";
    private static final String CLAIM_TYPE = "type";
    private static final String TYPE_ACCESS = "ACCESS";
    private static final String TYPE_REFRESH = "REFRESH";

    private final RsaKeyProvider rsaKeyProvider;
    private final AppProperties appProperties;

    public String createAccessToken(UUID userId, String email, UserRole role) {
        return buildToken(userId, email, role, TYPE_ACCESS, appProperties.getJwt().getAccessTokenExpirationMs());
    }

    public String createRefreshToken(UUID userId, String email, UserRole role) {
        return buildToken(userId, email, role, TYPE_REFRESH, appProperties.getJwt().getRefreshTokenExpirationMs());
    }

    private String buildToken(UUID userId, String email, UserRole role, String type, long expirationMs) {
        Instant now = Instant.now();
        return Jwts.builder()
                .id(UUID.randomUUID().toString())
                .subject(userId.toString())
                .issuer("workshop-ngser-bo")
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusMillis(expirationMs)))
                .claims(Map.of(CLAIM_ROLE, role.name(), CLAIM_TYPE, type, "email", email))
                .signWith(rsaKeyProvider.getPrivateKey(), Jwts.SIG.RS256)
                .compact();
    }

    public Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(rsaKeyProvider.getPublicKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public boolean isAccessToken(Claims claims) {
        return TYPE_ACCESS.equals(claims.get(CLAIM_TYPE, String.class));
    }

    public boolean isRefreshToken(Claims claims) {
        return TYPE_REFRESH.equals(claims.get(CLAIM_TYPE, String.class));
    }

    public UUID getUserId(Claims claims) {
        return UUID.fromString(claims.getSubject());
    }

    public UserRole getRole(Claims claims) {
        return UserRole.valueOf(claims.get(CLAIM_ROLE, String.class));
    }
}
