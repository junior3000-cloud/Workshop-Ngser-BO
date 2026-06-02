package com.ngser.workshop.bo.repository;

import com.ngser.workshop.bo.domain.entity.Participant;
import com.ngser.workshop.bo.domain.enums.AttendanceStatus;
import com.ngser.workshop.bo.domain.enums.InvitationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface ParticipantRepository extends JpaRepository<Participant, UUID> {

    Optional<Participant> findByEmailIgnoreCase(String email);

    Optional<Participant> findByQrCodeSignature(String qrCodeSignature);

    boolean existsByEmailIgnoreCase(String email);

    Page<Participant> findByInvitationStatus(InvitationStatus status, Pageable pageable);

    Page<Participant> findByAttendanceStatus(AttendanceStatus status, Pageable pageable);

    @Query("SELECT p FROM Participant p WHERE " +
           "LOWER(p.firstname) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(p.lastname) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(p.email) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(p.company) LIKE LOWER(CONCAT('%', :q, '%'))")
    Page<Participant> search(@Param("q") String query, Pageable pageable);
}
