package com.ngser.workshop.bo.controller.backoffice;

import com.ngser.workshop.bo.dto.session.SessionRequest;
import com.ngser.workshop.bo.dto.session.SessionResponse;
import com.ngser.workshop.bo.service.SessionService;
import com.ngser.workshop.bo.service.sse.ProgramSseBroadcaster;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/backoffice/sessions")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
public class SessionController {

    private final SessionService sessionService;
    private final ProgramSseBroadcaster programSseBroadcaster;

    @GetMapping
    public ResponseEntity<List<SessionResponse>> list() {
        return ResponseEntity.ok(sessionService.listAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<SessionResponse> get(@PathVariable UUID id) {
        return ResponseEntity.ok(sessionService.getById(id));
    }

    @GetMapping(value = "/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter subscribeProgramEvents() {
        return programSseBroadcaster.subscribe();
    }

    @PostMapping
    public ResponseEntity<SessionResponse> create(@Valid @RequestBody SessionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(sessionService.create(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<SessionResponse> update(@PathVariable UUID id, @Valid @RequestBody SessionRequest request) {
        return ResponseEntity.ok(sessionService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        sessionService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
