package com.ngser.workshop.bo.controller;

import com.ngser.workshop.bo.dto.auth.UserResponse;
import com.ngser.workshop.bo.repository.UserRepository;
import com.ngser.workshop.bo.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthMeController {

    private final UserRepository userRepository;

    @GetMapping("/me")
    public ResponseEntity<UserResponse> me() {
        var user = userRepository.findById(SecurityUtils.currentUserId()).orElseThrow();
        return ResponseEntity.ok(UserResponse.from(user));
    }
}
