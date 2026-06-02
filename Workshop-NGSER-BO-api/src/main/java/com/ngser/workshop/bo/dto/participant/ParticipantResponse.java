package com.ngser.workshop.bo.dto.participant;

import com.ngser.workshop.bo.domain.entity.Participant;
import com.ngser.workshop.bo.domain.enums.AttendanceStatus;
import com.ngser.workshop.bo.domain.enums.InvitationStatus;

import java.time.Instant;
import java.util.UUID;

public record ParticipantResponse(
        UUID id,
        String firstname,
        String lastname,
        String company,
        String position,
        String email,
        String phone,
        InvitationStatus invitationStatus,
        AttendanceStatus attendanceStatus,
        String qrCodePdfUrl,
        Instant confirmedAt,
        Instant createdAt) {

    public static ParticipantResponse from(Participant p) {
        return new ParticipantResponse(
                p.getId(),
                p.getFirstname(),
                p.getLastname(),
                p.getCompany(),
                p.getPosition(),
                p.getEmail(),
                p.getPhone(),
                p.getInvitationStatus(),
                p.getAttendanceStatus(),
                p.getQrCodePdfUrl(),
                p.getConfirmedAt(),
                p.getCreatedAt());
    }
}
