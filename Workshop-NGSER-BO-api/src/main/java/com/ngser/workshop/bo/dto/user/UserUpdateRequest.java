package com.ngser.workshop.bo.dto.user;

import com.ngser.workshop.bo.domain.enums.UserRole;
import lombok.Data;

@Data
public class UserUpdateRequest {
    private String firstname;
    private String lastname;
    private UserRole role;
    private Boolean active;
    private String password;
}
