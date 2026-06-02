package com.ngser.workshop.bo.service;

import com.ngser.workshop.bo.domain.entity.Question;
import com.ngser.workshop.bo.domain.entity.Questionnaire;
import com.ngser.workshop.bo.domain.entity.User;
import com.ngser.workshop.bo.domain.enums.QuestionType;
import com.ngser.workshop.bo.dto.questionnaire.QuestionRequest;
import com.ngser.workshop.bo.dto.questionnaire.QuestionnaireRequest;
import com.ngser.workshop.bo.dto.questionnaire.QuestionnaireResponse;
import com.ngser.workshop.bo.exception.ApiException;
import com.ngser.workshop.bo.exception.ErrorCode;
import com.ngser.workshop.bo.repository.AnswerRepository;
import com.ngser.workshop.bo.repository.QuestionRepository;
import com.ngser.workshop.bo.repository.QuestionnaireRepository;
import com.ngser.workshop.bo.repository.UserRepository;
import com.ngser.workshop.bo.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class QuestionnaireService {

    private final QuestionnaireRepository questionnaireRepository;
    private final QuestionRepository questionRepository;
    private final AnswerRepository answerRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    @Transactional(readOnly = true)
    public List<QuestionnaireResponse> list() {
        return questionnaireRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(QuestionnaireResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public QuestionnaireResponse getById(UUID id) {
        Questionnaire questionnaire = questionnaireRepository.findWithQuestionsById(id)
                .orElseThrow(() -> new ApiException(ErrorCode.RESOURCE_NOT_FOUND, HttpStatus.NOT_FOUND, "Questionnaire introuvable"));
        return QuestionnaireResponse.from(questionnaire);
    }

    @Transactional
    public QuestionnaireResponse create(QuestionnaireRequest request) {
        User creator = userRepository.findById(SecurityUtils.currentUserId()).orElseThrow();
        Questionnaire questionnaire = Questionnaire.builder()
                .title(request.getTitle())
                .published(request.isPublished())
                .createdBy(creator)
                .build();
        questionnaire = questionnaireRepository.save(questionnaire);
        auditService.log(creator.getId(), "CREATE_QUESTIONNAIRE", "Création questionnaire " + questionnaire.getTitle());
        return QuestionnaireResponse.from(questionnaire);
    }

    @Transactional
    public QuestionnaireResponse update(UUID id, QuestionnaireRequest request) {
        Questionnaire questionnaire = findOrThrow(id);
        questionnaire.setTitle(request.getTitle());
        questionnaire.setPublished(request.isPublished());
        auditService.log(SecurityUtils.currentUserId(), "UPDATE_QUESTIONNAIRE", "Mise à jour questionnaire " + id);
        return QuestionnaireResponse.from(questionnaireRepository.save(questionnaire));
    }

    @Transactional
    public QuestionnaireResponse.QuestionItem addQuestion(UUID questionnaireId, QuestionRequest request) {
        Questionnaire questionnaire = findOrThrow(questionnaireId);
        validateQuestion(request);
        Question question = Question.builder()
                .questionnaire(questionnaire)
                .label(request.getLabel())
                .type(request.getType())
                .options(request.getOptions())
                .sortOrder(request.getSortOrder())
                .build();
        question = questionRepository.save(question);
        return QuestionnaireResponse.QuestionItem.from(question);
    }

    @Transactional
    public void deleteQuestionnaire(UUID id) {
        Questionnaire questionnaire = findOrThrow(id);
        questionnaireRepository.delete(questionnaire);
        auditService.log(SecurityUtils.currentUserId(), "DELETE_QUESTIONNAIRE", "Suppression questionnaire " + id);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> analytics(UUID questionnaireId) {
        findOrThrow(questionnaireId);
        long totalAnswers = answerRepository.countByQuestionQuestionnaireId(questionnaireId);
        Map<String, Object> stats = new HashMap<>();
        stats.put("questionnaireId", questionnaireId);
        stats.put("totalAnswers", totalAnswers);
        auditService.log(SecurityUtils.currentUserId(), "VIEW_QUESTIONNAIRE_ANALYTICS",
                "Consultation analytics questionnaire " + questionnaireId);
        return stats;
    }

    private void validateQuestion(QuestionRequest request) {
        if ((request.getType() == QuestionType.SINGLE_CHOICE || request.getType() == QuestionType.MULTIPLE_CHOICE)
                && (request.getOptions() == null || request.getOptions().isEmpty())) {
            throw new ApiException(ErrorCode.VALIDATION_ERROR, HttpStatus.BAD_REQUEST,
                    "Les questions à choix doivent avoir des options");
        }
        if (request.getType() == QuestionType.RATING
                && request.getOptions() != null && !request.getOptions().isEmpty()) {
            // rating uses 1-5 without mandatory options
        }
    }

    private Questionnaire findOrThrow(UUID id) {
        return questionnaireRepository.findById(id)
                .orElseThrow(() -> new ApiException(ErrorCode.RESOURCE_NOT_FOUND, HttpStatus.NOT_FOUND, "Questionnaire introuvable"));
    }
}
