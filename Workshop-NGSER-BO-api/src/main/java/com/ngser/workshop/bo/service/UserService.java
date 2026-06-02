package com.ngser.workshop.bo.service;

import com.ngser.workshop.bo.domain.entity.User;
import com.ngser.workshop.bo.domain.enums.UserRole;
import com.ngser.workshop.bo.dto.auth.UserResponse;
import com.ngser.workshop.bo.dto.user.UserCreateRequest;
import com.ngser.workshop.bo.dto.user.UserUpdateRequest;
import com.ngser.workshop.bo.exception.ApiException;
import com.ngser.workshop.bo.exception.ErrorCode;
import com.ngser.workshop.bo.repository.UserRepository;
import com.ngser.workshop.bo.security.SecurityUtils;
import com.ngser.workshop.bo.service.storage.MinioStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final MinioStorageService minioStorageService;
    private final AuditService auditService;

    @Transactional(readOnly = true)
    public List<UserResponse> listBackOfficeUsers() {
        return userRepository.findByRoleIn(List.of(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HOST))
                .stream()
                .map(UserResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public UserResponse getById(UUID id) {
        return UserResponse.from(findOrThrow(id));
    }

    @Transactional
    public UserResponse create(UserCreateRequest request) {
        if (userRepository.existsByEmailIgnoreCase(request.getEmail())) {
            throw new ApiException(ErrorCode.DUPLICATE_RESOURCE, HttpStatus.CONFLICT, "Email déjà utilisé");
        }
        User user = User.builder()
                .email(request.getEmail().toLowerCase())
                .password(passwordEncoder.encode(request.getPassword()))
                .firstname(request.getFirstname())
                .lastname(request.getLastname())
                .role(request.getRole())
                .active(true)
                .build();
        user = userRepository.save(user);
        auditService.log(SecurityUtils.currentUserId(), "CREATE_USER", "Création utilisateur " + user.getEmail());
        return UserResponse.from(user);
    }

    @Transactional
    public UserResponse update(UUID id, UserUpdateRequest request) {
        User user = findOrThrow(id);
        if (request.getFirstname() != null) {
            user.setFirstname(request.getFirstname());
        }
        if (request.getLastname() != null) {
            user.setLastname(request.getLastname());
        }
        if (request.getRole() != null) {
            user.setRole(request.getRole());
        }
        if (request.getActive() != null) {
            user.setActive(request.getActive());
        }
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }
        auditService.log(SecurityUtils.currentUserId(), "UPDATE_USER", "Mise à jour utilisateur " + user.getEmail());
        return UserResponse.from(userRepository.save(user));
    }

    @Transactional
    public UserResponse uploadProfilePhoto(UUID id, MultipartFile file) {
        User user = findOrThrow(id);
        try {
            String url = minioStorageService.uploadProfilePhoto(
                    file.getBytes(), user.getId(), file.getContentType());
            user.setProfilePhotoUrl(url);
            userRepository.save(user);
            return UserResponse.from(user);
        } catch (Exception e) {
            throw new ApiException(ErrorCode.BAD_REQUEST, HttpStatus.BAD_REQUEST, "Upload photo impossible");
        }
    }

    @Transactional
    public void delete(UUID id) {
        User user = findOrThrow(id);
        userRepository.delete(user);
        auditService.log(SecurityUtils.currentUserId(), "DELETE_USER", "Suppression utilisateur " + user.getEmail());
    }

    private User findOrThrow(UUID id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ApiException(ErrorCode.RESOURCE_NOT_FOUND, HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
    }
}
