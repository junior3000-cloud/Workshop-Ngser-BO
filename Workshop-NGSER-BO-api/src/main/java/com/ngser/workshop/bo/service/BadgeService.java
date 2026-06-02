package com.ngser.workshop.bo.service;

import com.ngser.workshop.bo.domain.entity.Participant;
import com.ngser.workshop.bo.domain.enums.AttendanceStatus;
import com.ngser.workshop.bo.dto.badge.BadgeScanRequest;
import com.ngser.workshop.bo.dto.badge.BadgeScanResponse;
import com.ngser.workshop.bo.exception.ApiException;
import com.ngser.workshop.bo.exception.ErrorCode;
import com.ngser.workshop.bo.repository.ParticipantRepository;
import com.ngser.workshop.bo.security.SecurityUtils;
import com.ngser.workshop.bo.service.redis.BadgeIdempotencyService;
import com.ngser.workshop.bo.util.QrHmacService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class BadgeService {

    private final QrHmacService qrHmacService;
    private final ParticipantRepository participantRepository;
    private final BadgeIdempotencyService badgeIdempotencyService;
    private final AuditService auditService;

    @Transactional
    public BadgeScanResponse scan(BadgeScanRequest request) {
        UUID participantId = qrHmacService.validateAndExtractParticipantId(request.getQrToken());
        Participant participant = participantRepository.findById(participantId)
                .orElseThrow(() -> new ApiException(ErrorCode.RESOURCE_NOT_FOUND, HttpStatus.NOT_FOUND, "Participant introuvable"));

        if (participant.getQrCodeSignature() == null) {
            throw new ApiException(ErrorCode.QR_INVALID, HttpStatus.BAD_REQUEST, "QR non enregistré pour ce participant");
        }

        boolean alreadyPresent = participant.getAttendanceStatus() == AttendanceStatus.PRESENT;

        if (!badgeIdempotencyService.tryAcquireScan(participantId)) {
            auditService.log(SecurityUtils.currentUserId(), "BADGE_SCAN_DUPLICATE",
                    "Scan doublon pour " + participant.getEmail());
            throw new ApiException(ErrorCode.BADGE_DUPLICATE, HttpStatus.CONFLICT, "Scan déjà effectué (doublon)");
        }

        participant.setAttendanceStatus(AttendanceStatus.PRESENT);
        participantRepository.save(participant);

        auditService.log(SecurityUtils.currentUserId(), "BADGE_SCAN_SUCCESS",
                "Badgeage réussi: " + participant.getEmail());

        return new BadgeScanResponse(
                participant.getId(),
                participant.getFirstname(),
                participant.getLastname(),
                participant.getCompany(),
                AttendanceStatus.PRESENT,
                alreadyPresent);
    }
}
