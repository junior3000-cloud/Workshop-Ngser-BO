package com.ngser.workshop.bo.service;

import com.ngser.workshop.bo.domain.entity.Session;
import com.ngser.workshop.bo.dto.session.SessionRequest;
import com.ngser.workshop.bo.dto.session.SessionResponse;
import com.ngser.workshop.bo.exception.ApiException;
import com.ngser.workshop.bo.exception.ErrorCode;
import com.ngser.workshop.bo.repository.SessionRepository;
import com.ngser.workshop.bo.security.SecurityUtils;
import com.ngser.workshop.bo.service.sse.ProgramSseBroadcaster;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class SessionService {

    private final SessionRepository sessionRepository;
    private final AuditService auditService;
    private final ProgramSseBroadcaster programSseBroadcaster;

    @Transactional(readOnly = true)
    public List<SessionResponse> listAll() {
        return sessionRepository.findAllByOrderByStartTimeAsc().stream()
                .map(SessionResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public SessionResponse getById(UUID id) {
        return SessionResponse.from(findOrThrow(id));
    }

    @Transactional
    public SessionResponse create(SessionRequest request) {
        validateTimes(request);
        Session session = mapToEntity(new Session(), request);
        session = sessionRepository.save(session);
        notifyProgramUpdate("SESSION_CREATED", SessionResponse.from(session));
        auditService.log(SecurityUtils.currentUserId(), "CREATE_SESSION", "Création session " + session.getTitle());
        return SessionResponse.from(session);
    }

    @Transactional
    public SessionResponse update(UUID id, SessionRequest request) {
        validateTimes(request);
        Session session = findOrThrow(id);
        session = mapToEntity(session, request);
        session = sessionRepository.save(session);
        notifyProgramUpdate("SESSION_UPDATED", SessionResponse.from(session));
        auditService.log(SecurityUtils.currentUserId(), "UPDATE_PROGRAM", "Mise à jour session " + session.getTitle());
        return SessionResponse.from(session);
    }

    @Transactional
    public void delete(UUID id) {
        Session session = findOrThrow(id);
        sessionRepository.delete(session);
        notifyProgramUpdate("SESSION_DELETED", SessionResponse.from(session));
        auditService.log(SecurityUtils.currentUserId(), "DELETE_SESSION", "Suppression session " + session.getTitle());
    }

    private void notifyProgramUpdate(String event, SessionResponse payload) {
        programSseBroadcaster.broadcast(event, payload);
    }

    private void validateTimes(SessionRequest request) {
        if (request.getEndTime().isBefore(request.getStartTime())) {
            throw new ApiException(ErrorCode.VALIDATION_ERROR, HttpStatus.BAD_REQUEST,
                    "La date de fin doit être postérieure à la date de début");
        }
    }

    private Session mapToEntity(Session session, SessionRequest request) {
        session.setTitle(request.getTitle());
        session.setDescription(request.getDescription());
        session.setSpeakerName(request.getSpeakerName());
        session.setSpeakerCompanyPosition(request.getSpeakerCompanyPosition());
        session.setRoomName(request.getRoomName());
        session.setStartTime(request.getStartTime());
        session.setEndTime(request.getEndTime());
        return session;
    }

    private Session findOrThrow(UUID id) {
        return sessionRepository.findById(id)
                .orElseThrow(() -> new ApiException(ErrorCode.RESOURCE_NOT_FOUND, HttpStatus.NOT_FOUND, "Session introuvable"));
    }
}
