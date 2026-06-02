package com.ngser.workshop.bo.dto.badge;

import com.ngser.workshop.bo.domain.enums.AttendanceStatus;

import java.util.UUID;

public record BadgeScanResponse(
        UUID participantId,
        String firstname,
        String lastname,
        String company,
        AttendanceStatus attendanceStatus,
        boolean alreadyPresent) {
}
