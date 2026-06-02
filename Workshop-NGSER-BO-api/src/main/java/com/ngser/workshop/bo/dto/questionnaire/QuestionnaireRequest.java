package com.ngser.workshop.bo.dto.questionnaire;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class QuestionnaireRequest {
    @NotBlank
    private String title;
    private boolean published;
}
