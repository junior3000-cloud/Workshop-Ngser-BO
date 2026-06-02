package com.ngser.workshop.bo.dto.user;

import com.ngser.workshop.bo.domain.enums.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UserCreateRequest {
    @NotBlank @Email
    private String email;
    @NotBlank @Size(min = 8, max = 100)
    private String password;
    @NotBlank
    private String firstname;
    @NotBlank
    private String lastname;
    @NotNull
    private UserRole role;
}
