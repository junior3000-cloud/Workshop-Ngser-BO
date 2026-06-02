package com.ngser.workshop.bo.repository;

import com.ngser.workshop.bo.domain.entity.Session;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface SessionRepository extends JpaRepository<Session, UUID> {

    List<Session> findAllByOrderByStartTimeAsc();

    List<Session> findByStartTimeBetweenOrderByStartTimeAsc(Instant from, Instant to);
}
