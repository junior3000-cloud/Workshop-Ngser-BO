package com.ngser.workshop.bo.dto.auth;

import com.ngser.workshop.bo.domain.entity.User;
import com.ngser.workshop.bo.domain.enums.UserRole;

import java.time.Instant;
import java.util.UUID;

public record UserResponse(
        UUID id,
        String email,
        String firstname,
        String lastname,
        UserRole role,
        boolean active,
        String profilePhotoUrl,
        Instant createdAt) {

    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getEmail(),
                user.getFirstname(),
                user.getLastname(),
                user.getRole(),
                user.isActive(),
                user.getProfilePhotoUrl(),
                user.getCreatedAt());
    }
}
