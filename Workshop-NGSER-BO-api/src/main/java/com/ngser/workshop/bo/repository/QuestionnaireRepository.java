package com.ngser.workshop.bo.repository;

import com.ngser.workshop.bo.domain.entity.Questionnaire;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface QuestionnaireRepository extends JpaRepository<Questionnaire, UUID> {

    @EntityGraph(attributePaths = "questions")
    Optional<Questionnaire> findWithQuestionsById(UUID id);

    @EntityGraph(attributePaths = {"questions", "createdBy"})
    List<Questionnaire> findAllByOrderByCreatedAtDesc();
}
