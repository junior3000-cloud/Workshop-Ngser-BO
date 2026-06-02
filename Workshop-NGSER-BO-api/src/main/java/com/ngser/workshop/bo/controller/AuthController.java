package com.ngser.workshop.bo.controller;

import com.ngser.workshop.bo.config.AppProperties;
import com.ngser.workshop.bo.dto.auth.LoginRequest;
import com.ngser.workshop.bo.dto.auth.UserResponse;
import com.ngser.workshop.bo.service.AuthService;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.Optional;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final AppProperties appProperties;

    @PostMapping("/login")
    public ResponseEntity<UserResponse> login(@Valid @RequestBody LoginRequest request, HttpServletResponse response) {
        return ResponseEntity.ok(authService.login(request, response));
    }

    @PostMapping("/refresh")
    public ResponseEntity<UserResponse> refresh(HttpServletRequest request, HttpServletResponse response) {
        String refreshToken = resolveRefreshToken(request)
                .orElseThrow(() -> new IllegalArgumentException("Refresh token manquant"));
        return ResponseEntity.ok(authService.refresh(refreshToken, response));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request, HttpServletResponse response) {
        String token = resolveRefreshToken(request).orElse("");
        authService.logout(token, response);
        return ResponseEntity.noContent().build();
    }

    private Optional<String> resolveRefreshToken(HttpServletRequest request) {
        String cookieName = appProperties.getJwt().getRefreshCookieName();
        if (request.getCookies() == null) {
            return Optional.empty();
        }
        return Arrays.stream(request.getCookies())
                .filter(c -> cookieName.equals(c.getName()))
                .map(Cookie::getValue)
                .findFirst();
    }
}
