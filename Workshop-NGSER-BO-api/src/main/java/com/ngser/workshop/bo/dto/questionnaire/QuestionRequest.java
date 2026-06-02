package com.ngser.workshop.bo.dto.questionnaire;

import com.ngser.workshop.bo.domain.enums.QuestionType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

@Data
public class QuestionRequest {
    @NotBlank
    private String label;
    @NotNull
    private QuestionType type;
    private List<String> options;
    private int sortOrder;
}
