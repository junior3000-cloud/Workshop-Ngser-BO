package com.ngser.workshop.bo.service;

import com.ngser.workshop.bo.config.AppProperties;
import com.ngser.workshop.bo.domain.entity.User;
import com.ngser.workshop.bo.dto.auth.LoginRequest;
import com.ngser.workshop.bo.dto.auth.UserResponse;
import com.ngser.workshop.bo.exception.ApiException;
import com.ngser.workshop.bo.exception.ErrorCode;
import com.ngser.workshop.bo.repository.UserRepository;
import com.ngser.workshop.bo.security.JwtTokenProvider;
import com.ngser.workshop.bo.security.UserPrincipal;
import com.ngser.workshop.bo.service.redis.RefreshTokenStore;
import io.jsonwebtoken.Claims;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;
    private final UserRepository userRepository;
    private final AppProperties appProperties;
    private final RefreshTokenStore refreshTokenStore;
    private final AuditService auditService;

    @Transactional(readOnly = true)
    public UserResponse login(LoginRequest request, HttpServletResponse response) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword()));
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        User user = userRepository.findById(principal.getId()).orElseThrow();

        String accessToken = jwtTokenProvider.createAccessToken(user.getId(), user.getEmail(), user.getRole());
        String refreshToken = jwtTokenProvider.createRefreshToken(user.getId(), user.getEmail(), user.getRole());

        Claims refreshClaims = jwtTokenProvider.parseClaims(refreshToken);
        refreshTokenStore.store(
                user.getId(),
                refreshClaims.getId(),
                Duration.ofMillis(appProperties.getJwt().getRefreshTokenExpirationMs()));

        writeCookies(response, accessToken, refreshToken);
        auditService.log(user.getId(), "LOGIN_SUCCESS", "Connexion back-office");

        return UserResponse.from(user);
    }

    @Transactional(readOnly = true)
    public UserResponse refresh(String refreshToken, HttpServletResponse response) {
        Claims claims = jwtTokenProvider.parseClaims(refreshToken);
        if (!jwtTokenProvider.isRefreshToken(claims)) {
            throw new ApiException(ErrorCode.UNAUTHORIZED, HttpStatus.UNAUTHORIZED, "Refresh token invalide");
        }
        var userId = jwtTokenProvider.getUserId(claims);
        if (!refreshTokenStore.exists(userId, claims.getId())) {
            throw new ApiException(ErrorCode.UNAUTHORIZED, HttpStatus.UNAUTHORIZED, "Refresh token révoqué ou expiré");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(ErrorCode.RESOURCE_NOT_FOUND, HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
        if (!user.isActive()) {
            throw new ApiException(ErrorCode.FORBIDDEN, HttpStatus.FORBIDDEN, "Compte désactivé");
        }

        String newAccess = jwtTokenProvider.createAccessToken(user.getId(), user.getEmail(), user.getRole());
        String newRefresh = jwtTokenProvider.createRefreshToken(user.getId(), user.getEmail(), user.getRole());
        refreshTokenStore.revoke(userId, claims.getId());
        Claims newRefreshClaims = jwtTokenProvider.parseClaims(newRefresh);
        refreshTokenStore.store(userId, newRefreshClaims.getId(),
                Duration.ofMillis(appProperties.getJwt().getRefreshTokenExpirationMs()));

        writeCookies(response, newAccess, newRefresh);
        return UserResponse.from(user);
    }

    public void logout(String refreshToken, HttpServletResponse response) {
        if (refreshToken != null && !refreshToken.isBlank()) {
            try {
                Claims claims = jwtTokenProvider.parseClaims(refreshToken);
                refreshTokenStore.revoke(jwtTokenProvider.getUserId(claims), claims.getId());
            } catch (Exception ignored) {
                // ignore invalid token on logout
            }
        }
        clearCookies(response);
    }

    private void writeCookies(HttpServletResponse response, String accessToken, String refreshToken) {
        response.addHeader("Set-Cookie", buildCookie(appProperties.getJwt().getAccessCookieName(), accessToken,
                (int) (appProperties.getJwt().getAccessTokenExpirationMs() / 1000)).toString());
        response.addHeader("Set-Cookie", buildCookie(appProperties.getJwt().getRefreshCookieName(), refreshToken,
                (int) (appProperties.getJwt().getRefreshTokenExpirationMs() / 1000)).toString());
    }

    private void clearCookies(HttpServletResponse response) {
        response.addHeader("Set-Cookie", buildCookie(appProperties.getJwt().getAccessCookieName(), "", 0).toString());
        response.addHeader("Set-Cookie", buildCookie(appProperties.getJwt().getRefreshCookieName(), "", 0).toString());
    }

    private ResponseCookie buildCookie(String name, String value, int maxAgeSeconds) {
        return ResponseCookie.from(name, value)
                .httpOnly(true)
                .secure(false)
                .path("/")
                .maxAge(maxAgeSeconds)
                .sameSite("Lax")
                .build();
    }
}
