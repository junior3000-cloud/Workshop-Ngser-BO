package com.ngser.workshop.bo.exception;

import lombok.Builder;
import lombok.Value;

import java.time.Instant;
import java.util.Map;

@Value
@Builder
public class ErrorResponse {
    Instant timestamp;
    ErrorCode code;
    String message;
    String path;
    Map<String, String> fieldErrors;

    public static ErrorResponse of(ErrorCode code, String message, String path) {
        return ErrorResponse.builder()
                .timestamp(Instant.now())
                .code(code)
                .message(message)
                .path(path)
                .build();
    }

    public static ErrorResponse of(ErrorCode code, String message, String path, Map<String, String> fieldErrors) {
        return ErrorResponse.builder()
                .timestamp(Instant.now())
                .code(code)
                .message(message)
                .path(path)
                .fieldErrors(fieldErrors)
                .build();
    }
}
