package com.medcore.common.exception;

import jakarta.validation.ConstraintViolationException;

import org.springframework.http.HttpStatus;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import java.time.LocalDateTime;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import com.google.genai.errors.ServerException;
import com.google.genai.errors.GenAiIOException;
import com.google.genai.errors.ClientException;
import java.net.SocketTimeoutException;
import org.springframework.ai.retry.TransientAiException;
import org.springframework.ai.retry.NonTransientAiException;


@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    @ExceptionHandler(DuplicateResourceException.class)
    public ResponseEntity<ErrorResponse> handleDuplicateResourceException(
            DuplicateResourceException ex) {

        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ErrorResponse.builder()
                        .success(false)
                        .errorCode("DUPLICATE_RESOURCE")
                        .message(ex.getMessage())
                        .timestamp(LocalDateTime.now())
                        .build());
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleResourceNotFoundException(
            ResourceNotFoundException ex) {

        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(ErrorResponse.builder()
                        .success(false)
                        .errorCode("RESOURCE_NOT_FOUND")
                        .message(ex.getMessage())
                        .timestamp(LocalDateTime.now())
                        .build());
    }

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ErrorResponse> handleBusinessException(
            BusinessException ex) {

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(ErrorResponse.builder()
                        .success(false)
                        .errorCode("BUSINESS_EXCEPTION")
                        .message(ex.getMessage())
                        .timestamp(LocalDateTime.now())
                        .build());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidationException(
            MethodArgumentNotValidException ex) {

        String message = ex.getBindingResult()
                .getFieldError()
                .getDefaultMessage();

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(ErrorResponse.builder()
                        .success(false)
                        .errorCode("VALIDATION_ERROR")
                        .message(message)
                        .timestamp(LocalDateTime.now())
                        .build());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleDataIntegrityViolation(
            DataIntegrityViolationException ex) {

        log.warn("Database constraint violation", ex);

        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ErrorResponse.builder()
                        .success(false)
                        .errorCode("DATA_CONFLICT")
                        .message("The requested operation conflicts with existing data")
                        .timestamp(LocalDateTime.now())
                        .build());
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponse> handleAccessDenied(
            AccessDeniedException ex) {

        return ResponseEntity
                .status(HttpStatus.FORBIDDEN)
                .body(ErrorResponse.builder()
                        .success(false)
                        .errorCode("ACCESS_DENIED")
                        .message(ex.getMessage())
                        .timestamp(LocalDateTime.now())
                        .build());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleException(Exception ex) {

        log.error("Unexpected application error", ex);

        return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ErrorResponse.builder()
                        .success(false)
                        .errorCode("INTERNAL_SERVER_ERROR")
                        .message("Something went wrong. Please try again later.")
                        .timestamp(LocalDateTime.now())
                        .build());
    }
    
    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ErrorResponse> handleConstraintViolation(
            ConstraintViolationException ex) {

        log.warn("AI response validation failed: {}", ex.getMessage());

        return ResponseEntity
                .status(HttpStatus.BAD_GATEWAY)
                .body(ErrorResponse.builder()
                        .success(false)
                        .errorCode("AI_INVALID_RESPONSE")
                        .message("AI generated an invalid response. Please try again.")
                        .timestamp(LocalDateTime.now())
                        .build());
    }
    
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ErrorResponse> handleResponseStatus(
            ResponseStatusException ex) {

        return ResponseEntity
                .status(ex.getStatusCode())
                .body(ErrorResponse.builder()
                        .success(false)
                        .errorCode("HTTP_" + ex.getStatusCode().value())
                        .message(ex.getReason())
                        .timestamp(LocalDateTime.now())
                        .build());
    }
    
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ErrorResponse> handleMaxUploadSize(
            MaxUploadSizeExceededException ex) {

        return ResponseEntity
                .status(HttpStatus.PAYLOAD_TOO_LARGE)
                .body(ErrorResponse.builder()
                        .success(false)
                        .errorCode("FILE_TOO_LARGE")
                        .message("Maximum allowed PDF size is 5 MB.")
                        .timestamp(LocalDateTime.now())
                        .build());
    }
    
    @ExceptionHandler({
        ServerException.class,
        GenAiIOException.class,
        TransientAiException.class
    })
    public ResponseEntity<ErrorResponse> handleAiUnavailable(
        Exception ex) {

    log.warn("AI provider failure: {}",
            ex.getClass().getSimpleName());
    
    Throwable cause = ex;

    while (cause != null) {

        if (cause instanceof SocketTimeoutException) {

            return ResponseEntity
                    .status(HttpStatus.GATEWAY_TIMEOUT)
                    .body(ErrorResponse.builder()
                            .success(false)
                            .errorCode("AI_TIMEOUT")
                            .message("AI assistant took too long to respond. Please try again.")
                            .timestamp(LocalDateTime.now())
                            .build());
        }

        cause = cause.getCause();
    }

    return ResponseEntity
            .status(HttpStatus.SERVICE_UNAVAILABLE)
            .body(ErrorResponse.builder()
                    .success(false)
                    .errorCode("AI_SERVICE_UNAVAILABLE")
                    .message("AI assistant is temporarily unavailable. Please try again later.")
                    .timestamp(LocalDateTime.now())
                    .build());
}
    
    @ExceptionHandler({
        ClientException.class,
        NonTransientAiException.class
    })
    public ResponseEntity<ErrorResponse> handleAiClientError(
            Exception ex) {

        log.warn("AI provider rejected the request: {}",
                ex.getClass().getSimpleName());

        return ResponseEntity
                .status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(ErrorResponse.builder()
                        .success(false)
                        .errorCode("AI_PROVIDER_ERROR")
                        .message("AI assistant is temporarily unavailable. Please try again later.")
                        .timestamp(LocalDateTime.now())
                        .build());
    }
    
    
}