package com.ngser.workshop.bo.dto.session;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.Instant;

@Data
public class SessionRequest {
    @NotBlank
    private String title;
    private String description;
    private String speakerName;
    private String speakerCompanyPosition;
    private String roomName;
    @NotNull
    private Instant startTime;
    @NotNull
    private Instant endTime;
}
