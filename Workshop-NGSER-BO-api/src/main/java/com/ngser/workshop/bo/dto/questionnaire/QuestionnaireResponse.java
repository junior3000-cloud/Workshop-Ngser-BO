package com.ngser.workshop.bo.dto.questionnaire;

import com.ngser.workshop.bo.domain.entity.Question;
import com.ngser.workshop.bo.domain.entity.Questionnaire;
import com.ngser.workshop.bo.domain.enums.QuestionType;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record QuestionnaireResponse(
        UUID id,
        String title,
        boolean published,
        UUID createdById,
        Instant createdAt,
        List<QuestionItem> questions) {

    public static QuestionnaireResponse from(Questionnaire q) {
        List<QuestionItem> items = q.getQuestions().stream()
                .map(QuestionItem::from)
                .toList();
        return new QuestionnaireResponse(
                q.getId(),
                q.getTitle(),
                q.isPublished(),
                q.getCreatedBy().getId(),
                q.getCreatedAt(),
                items);
    }

    public record QuestionItem(UUID id, String label, QuestionType type, List<String> options, int sortOrder) {
        public static QuestionItem from(Question question) {
            return new QuestionItem(
                    question.getId(),
                    question.getLabel(),
                    question.getType(),
                    question.getOptions(),
                    question.getSortOrder());
        }
    }
}
