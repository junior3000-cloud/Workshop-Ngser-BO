package com.ngser.workshop.bo.controller.backoffice;

import com.ngser.workshop.bo.dto.questionnaire.QuestionRequest;
import com.ngser.workshop.bo.dto.questionnaire.QuestionnaireRequest;
import com.ngser.workshop.bo.dto.questionnaire.QuestionnaireResponse;
import com.ngser.workshop.bo.service.QuestionnaireService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/backoffice/questionnaires")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
public class QuestionnaireController {

    private final QuestionnaireService questionnaireService;

    @GetMapping
    public ResponseEntity<List<QuestionnaireResponse>> list() {
        return ResponseEntity.ok(questionnaireService.list());
    }

    @GetMapping("/{id}")
    public ResponseEntity<QuestionnaireResponse> get(@PathVariable UUID id) {
        return ResponseEntity.ok(questionnaireService.getById(id));
    }

    @PostMapping
    public ResponseEntity<QuestionnaireResponse> create(@Valid @RequestBody QuestionnaireRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(questionnaireService.create(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<QuestionnaireResponse> update(@PathVariable UUID id, @Valid @RequestBody QuestionnaireRequest request) {
        return ResponseEntity.ok(questionnaireService.update(id, request));
    }

    @PostMapping("/{id}/questions")
    public ResponseEntity<QuestionnaireResponse.QuestionItem> addQuestion(
            @PathVariable UUID id,
            @Valid @RequestBody QuestionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(questionnaireService.addQuestion(id, request));
    }

    @GetMapping("/{id}/analytics")
    public ResponseEntity<Map<String, Object>> analytics(@PathVariable UUID id) {
        return ResponseEntity.ok(questionnaireService.analytics(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        questionnaireService.deleteQuestionnaire(id);
        return ResponseEntity.noContent().build();
    }
}
