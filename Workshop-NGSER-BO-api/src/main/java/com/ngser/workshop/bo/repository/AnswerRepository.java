package com.ngser.workshop.bo.repository;

import com.ngser.workshop.bo.domain.entity.Answer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface AnswerRepository extends JpaRepository<Answer, UUID> {

    List<Answer> findByQuestionQuestionnaireId(UUID questionnaireId);

    @Query("SELECT a.ratingValue, COUNT(a) FROM Answer a WHERE a.question.id = :questionId AND a.ratingValue IS NOT NULL GROUP BY a.ratingValue")
    List<Object[]> countRatingsByQuestion(@Param("questionId") UUID questionId);

    long countByQuestionQuestionnaireId(UUID questionnaireId);
}
