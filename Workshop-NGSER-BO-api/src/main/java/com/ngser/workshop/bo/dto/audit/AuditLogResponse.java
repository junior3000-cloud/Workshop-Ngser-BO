package com.ngser.workshop.bo.dto.audit;

import com.ngser.workshop.bo.domain.entity.AuditLog;

import java.time.Instant;
import java.util.UUID;

public record AuditLogResponse(
        Long id,
        UUID userId,
        String userEmail,
        String actionType,
        String details,
        String ipAddress,
        Instant timestamp) {

    public static AuditLogResponse from(AuditLog log) {
        return new AuditLogResponse(
                log.getId(),
                log.getUser() != null ? log.getUser().getId() : null,
                log.getUser() != null ? log.getUser().getEmail() : null,
                log.getActionType(),
                log.getDetails(),
                log.getIpAddress(),
                log.getTimestamp());
    }
}
