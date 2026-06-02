package com.ngser.workshop.bo.service;

import com.ngser.workshop.bo.domain.entity.Participant;
import com.ngser.workshop.bo.domain.enums.InvitationStatus;
import com.ngser.workshop.bo.dto.participant.ParticipantRequest;
import com.ngser.workshop.bo.dto.participant.ParticipantResponse;
import com.ngser.workshop.bo.exception.ApiException;
import com.ngser.workshop.bo.exception.ErrorCode;
import com.ngser.workshop.bo.repository.ParticipantRepository;
import com.ngser.workshop.bo.security.SecurityUtils;
import com.ngser.workshop.bo.service.storage.MinioStorageService;
import com.ngser.workshop.bo.util.QrCodeImageGenerator;
import com.ngser.workshop.bo.util.QrHmacService;
import com.ngser.workshop.bo.util.QrPdfGenerator;
import com.opencsv.CSVReader;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ParticipantService {

    private final ParticipantRepository participantRepository;
    private final QrHmacService qrHmacService;
    private final QrCodeImageGenerator qrCodeImageGenerator;
    private final QrPdfGenerator qrPdfGenerator;
    private final MinioStorageService minioStorageService;
    private final AuditService auditService;

    @Transactional(readOnly = true)
    public Page<ParticipantResponse> list(Pageable pageable, String search) {
        Page<Participant> page = (search == null || search.isBlank())
                ? participantRepository.findAll(pageable)
                : participantRepository.search(search.trim(), pageable);
        return page.map(ParticipantResponse::from);
    }

    @Transactional(readOnly = true)
    public ParticipantResponse getById(UUID id) {
        return ParticipantResponse.from(findOrThrow(id));
    }

    @Transactional
    public ParticipantResponse create(ParticipantRequest request) {
        if (participantRepository.existsByEmailIgnoreCase(request.getEmail())) {
            throw new ApiException(ErrorCode.DUPLICATE_RESOURCE, HttpStatus.CONFLICT, "Email participant déjà existant");
        }
        Participant participant = mapToEntity(new Participant(), request);
        participant = participantRepository.save(participant);
        auditService.log(SecurityUtils.currentUserId(), "CREATE_PARTICIPANT", "Création " + participant.getEmail());
        return ParticipantResponse.from(participant);
    }

    @Transactional
    public ParticipantResponse update(UUID id, ParticipantRequest request) {
        Participant participant = findOrThrow(id);
        participant = mapToEntity(participant, request);
        auditService.log(SecurityUtils.currentUserId(), "UPDATE_PARTICIPANT", "Mise à jour " + participant.getEmail());
        return ParticipantResponse.from(participantRepository.save(participant));
    }

    @Transactional
    public ParticipantResponse updateInvitationStatus(UUID id, InvitationStatus status) {
        Participant participant = findOrThrow(id);
        participant.setInvitationStatus(status);
        if (status == InvitationStatus.CONFIRMED) {
            participant.setConfirmedAt(Instant.now());
        }
        auditService.log(SecurityUtils.currentUserId(), "UPDATE_INVITATION_STATUS",
                "Statut invitation " + participant.getEmail() + " -> " + status);
        return ParticipantResponse.from(participantRepository.save(participant));
    }

    @Transactional
    public ParticipantResponse generateQrCode(UUID id) {
        Participant participant = findOrThrow(id);
        QrHmacService.QrPayload payload = qrHmacService.generate(participant.getId());
        participant.setQrCodeSignature(payload.signature());

        byte[] qrPng = qrCodeImageGenerator.generatePng(payload.token(), 400);
        byte[] pdf = qrPdfGenerator.createPdfWithQr(qrPng,
                participant.getFirstname() + " " + participant.getLastname());
        String pdfUrl = minioStorageService.uploadQrPdf(pdf, participant.getId());
        participant.setQrCodePdfUrl(pdfUrl);

        participant = participantRepository.save(participant);
        auditService.log(SecurityUtils.currentUserId(), "GENERATE_QR", "QR généré pour " + participant.getEmail());
        return ParticipantResponse.from(participant);
    }

    @Transactional
    public List<ParticipantResponse> importCsv(MultipartFile file) {
        List<ParticipantResponse> imported = new ArrayList<>();
        try (CSVReader reader = new CSVReader(new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            String[] header = reader.readNext();
            if (header == null) {
                throw new ApiException(ErrorCode.BAD_REQUEST, HttpStatus.BAD_REQUEST, "Fichier CSV vide");
            }
            String[] row;
            while ((row = reader.readNext()) != null) {
                if (row.length < 4) {
                    continue;
                }
                ParticipantRequest req = new ParticipantRequest();
                req.setFirstname(row[0].trim());
                req.setLastname(row[1].trim());
                req.setEmail(row[2].trim());
                req.setCompany(row.length > 3 ? row[3].trim() : null);
                req.setPosition(row.length > 4 ? row[4].trim() : null);
                req.setPhone(row.length > 5 ? row[5].trim() : null);
                req.setInvitationStatus(InvitationStatus.PENDING);
                if (!participantRepository.existsByEmailIgnoreCase(req.getEmail())) {
                    imported.add(create(req));
                }
            }
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            throw new ApiException(ErrorCode.BAD_REQUEST, HttpStatus.BAD_REQUEST, "Import CSV invalide: " + e.getMessage());
        }
        auditService.log(SecurityUtils.currentUserId(), "IMPORT_CSV_PARTICIPANTS",
                "Import CSV: " + imported.size() + " participants créés");
        return imported;
    }

    @Transactional(readOnly = true)
    public List<ParticipantResponse> exportAll() {
        auditService.log(SecurityUtils.currentUserId(), "EXPORT_EXCEL_PARTICIPANTS", "Export listing participants");
        return participantRepository.findAll().stream().map(ParticipantResponse::from).toList();
    }

    @Transactional
    public void delete(UUID id) {
        Participant participant = findOrThrow(id);
        participantRepository.delete(participant);
        auditService.log(SecurityUtils.currentUserId(), "DELETE_PARTICIPANT", "Suppression " + participant.getEmail());
    }

    private Participant mapToEntity(Participant participant, ParticipantRequest request) {
        participant.setFirstname(request.getFirstname());
        participant.setLastname(request.getLastname());
        participant.setCompany(request.getCompany());
        participant.setPosition(request.getPosition());
        participant.setEmail(request.getEmail().toLowerCase());
        participant.setPhone(request.getPhone());
        if (request.getInvitationStatus() != null) {
            participant.setInvitationStatus(request.getInvitationStatus());
        }
        return participant;
    }

    private Participant findOrThrow(UUID id) {
        return participantRepository.findById(id)
                .orElseThrow(() -> new ApiException(ErrorCode.RESOURCE_NOT_FOUND, HttpStatus.NOT_FOUND, "Participant introuvable"));
    }
}
