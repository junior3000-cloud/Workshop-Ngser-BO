package com.ngser.workshop.bo.dto.badge;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class BadgeScanRequest {
    @NotBlank
    private String qrToken;
}
