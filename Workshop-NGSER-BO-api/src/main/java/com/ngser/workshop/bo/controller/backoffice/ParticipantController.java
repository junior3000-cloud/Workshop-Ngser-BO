package com.ngser.workshop.bo.controller.backoffice;

import com.ngser.workshop.bo.dto.common.PageResponse;
import com.ngser.workshop.bo.dto.participant.InvitationStatusUpdateRequest;
import com.ngser.workshop.bo.dto.participant.ParticipantRequest;
import com.ngser.workshop.bo.dto.participant.ParticipantResponse;
import com.ngser.workshop.bo.service.ParticipantService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/backoffice/participants")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
public class ParticipantController {

    private final ParticipantService participantService;

    @GetMapping
    public ResponseEntity<PageResponse<ParticipantResponse>> list(
            @RequestParam(required = false) String search,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(PageResponse.from(participantService.list(pageable, search)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ParticipantResponse> get(@PathVariable UUID id) {
        return ResponseEntity.ok(participantService.getById(id));
    }

    @PostMapping
    public ResponseEntity<ParticipantResponse> create(@Valid @RequestBody ParticipantRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(participantService.create(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ParticipantResponse> update(@PathVariable UUID id, @Valid @RequestBody ParticipantRequest request) {
        return ResponseEntity.ok(participantService.update(id, request));
    }

    @PatchMapping("/{id}/invitation-status")
    public ResponseEntity<ParticipantResponse> updateInvitation(
            @PathVariable UUID id,
            @Valid @RequestBody InvitationStatusUpdateRequest request) {
        return ResponseEntity.ok(participantService.updateInvitationStatus(id, request.getInvitationStatus()));
    }

    @PostMapping("/{id}/qr-code")
    public ResponseEntity<ParticipantResponse> generateQr(@PathVariable UUID id) {
        return ResponseEntity.ok(participantService.generateQrCode(id));
    }

    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<List<ParticipantResponse>> importCsv(@RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(participantService.importCsv(file));
    }

    @GetMapping("/export")
    public ResponseEntity<List<ParticipantResponse>> export() {
        return ResponseEntity.ok(participantService.exportAll());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        participantService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
