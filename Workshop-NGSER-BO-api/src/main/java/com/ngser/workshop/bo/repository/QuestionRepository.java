package com.ngser.workshop.bo.repository;

import com.ngser.workshop.bo.domain.entity.Question;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface QuestionRepository extends JpaRepository<Question, UUID> {

    List<Question> findByQuestionnaireIdOrderBySortOrderAsc(UUID questionnaireId);
}
