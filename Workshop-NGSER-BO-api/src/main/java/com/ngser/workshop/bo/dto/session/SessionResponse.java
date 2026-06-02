package com.ngser.workshop.bo.dto.session;

import com.ngser.workshop.bo.domain.entity.Session;

import java.time.Instant;
import java.util.UUID;

public record SessionResponse(
        UUID id,
        String title,
        String description,
        String speakerName,
        String speakerCompanyPosition,
        String roomName,
        Instant startTime,
        Instant endTime,
        Instant updatedAt) {

    public static SessionResponse from(Session s) {
        return new SessionResponse(
                s.getId(),
                s.getTitle(),
                s.getDescription(),
                s.getSpeakerName(),
                s.getSpeakerCompanyPosition(),
                s.getRoomName(),
                s.getStartTime(),
                s.getEndTime(),
                s.getUpdatedAt());
    }
}
