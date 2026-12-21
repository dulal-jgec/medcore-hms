package com.medcore.mednexa.exception;

import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.web.ErrorResponseException;

import com.google.genai.errors.ServerException;
import com.google.genai.errors.GenAiIOException;
import com.google.genai.errors.ClientException;

import org.springframework.ai.retry.TransientAiException;
import org.springframework.ai.retry.NonTransientAiException;

import java.net.SocketTimeoutException;
import java.time.LocalDateTime;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    // Common error response builder
    private ResponseEntity<ErrorResponse> buildResponse(
            HttpStatusCode status,
            String errorCode,
            String message) {

        return ResponseEntity.status(status)
                .body(ErrorResponse.builder()
                        .success(false)
                        .errorCode(errorCode)
                        .message(message)
                        .timestamp(LocalDateTime.now())
                        .build());
    }

    // Request validation
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(
            MethodArgumentNotValidException ex) {

        var fieldError = ex.getBindingResult().getFieldError();

        String message = fieldError != null
                ? fieldError.getDefaultMessage()
                : "Invalid request.";

        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "VALIDATION_ERROR",
                message
        );
    }

    // Invalid request body, UUID or missing PDF
    @ExceptionHandler({
            HttpMessageNotReadableException.class,
            MethodArgumentTypeMismatchException.class,
            MissingServletRequestPartException.class
    })
    public ResponseEntity<ErrorResponse> handleInvalidRequest(
            Exception ex) {

        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "INVALID_REQUEST",
                "Invalid or incomplete request."
        );
    }

    // Unauthorized
    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ErrorResponse> handleAuthentication(
            AuthenticationException ex) {

        return buildResponse(
                HttpStatus.UNAUTHORIZED,
                "UNAUTHORIZED",
                "Authentication is required."
        );
    }

    // Role and tenant access denied
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponse> handleAccessDenied(
            AccessDeniedException ex) {

        return buildResponse(
                HttpStatus.FORBIDDEN,
                "ACCESS_DENIED",
                "You do not have permission to access this resource."
        );
    }

    // Database conflict
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleDataConflict(
            DataIntegrityViolationException ex) {

        log.warn("Database constraint violation");

        return buildResponse(
                HttpStatus.CONFLICT,
                "DATA_CONFLICT",
                "The operation conflicts with existing data."
        );
    }

    // PostgreSQL or Redis unavailable
    @ExceptionHandler({
            DataAccessResourceFailureException.class,
            RedisConnectionFailureException.class
    })
    public ResponseEntity<ErrorResponse> handleInfrastructureFailure(
            Exception ex) {

        log.warn("Infrastructure failure: {}",
                ex.getClass().getSimpleName());

        return buildResponse(
                HttpStatus.SERVICE_UNAVAILABLE,
                "SERVICE_UNAVAILABLE",
                "Service is temporarily unavailable. Please try again."
        );
    }

    // Constraint validation
    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ErrorResponse> handleConstraintViolation(
            ConstraintViolationException ex) {

        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "VALIDATION_ERROR",
                "Request validation failed."
        );
    }

    // Existing custom HTTP errors
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ErrorResponse> handleResponseStatus(
            ResponseStatusException ex) {

        return buildResponse(
                ex.getStatusCode(),
                "HTTP_" + ex.getStatusCode().value(),
                ex.getReason()
        );
    }

    // Other Spring MVC HTTP errors
    @ExceptionHandler(ErrorResponseException.class)
    public ResponseEntity<ErrorResponse> handleMvcError(
            ErrorResponseException ex) {

        return buildResponse(
                ex.getStatusCode(),
                "HTTP_" + ex.getStatusCode().value(),
                "The request could not be processed."
        );
    }

    // PDF upload size exceeded
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ErrorResponse> handleMaxUploadSize(
            MaxUploadSizeExceededException ex) {

        return buildResponse(
                HttpStatus.PAYLOAD_TOO_LARGE,
                "FILE_TOO_LARGE",
                "Maximum allowed PDF size is 5 MB."
        );
    }

    // Temporary Gemini failure
    @ExceptionHandler({
            ServerException.class,
            GenAiIOException.class,
            TransientAiException.class
    })
    public ResponseEntity<ErrorResponse> handleAiUnavailable(
            Exception ex) {

        log.warn("AI provider failure: {}",
                ex.getClass().getSimpleName());

        if (hasCause(ex, SocketTimeoutException.class)) {

            return buildResponse(
                    HttpStatus.GATEWAY_TIMEOUT,
                    "AI_TIMEOUT",
                    "AI assistant took too long to respond. Please try again."
            );
        }

        return buildResponse(
                HttpStatus.SERVICE_UNAVAILABLE,
                "AI_SERVICE_UNAVAILABLE",
                "AI assistant is temporarily unavailable. Please try again later."
        );
    }

    // Gemini rejected the request
    @ExceptionHandler({
            ClientException.class,
            NonTransientAiException.class
    })
    public ResponseEntity<ErrorResponse> handleAiClientError(
            Exception ex) {

        log.warn("AI provider rejected request: {}",
                ex.getClass().getSimpleName());

        return buildResponse(
                HttpStatus.SERVICE_UNAVAILABLE,
                "AI_PROVIDER_ERROR",
                "AI assistant is temporarily unavailable. Please try again later."
        );
    }

    // Unexpected and wrapped exceptions
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleException(
            Exception ex) {

        if (hasCause(ex, ServerException.class)
                || hasCause(ex, GenAiIOException.class)
                || hasCause(ex, TransientAiException.class)) {

            return handleAiUnavailable(ex);
        }

        if (hasCause(ex, ClientException.class)
                || hasCause(ex, NonTransientAiException.class)) {

            return handleAiClientError(ex);
        }

        log.error("Unexpected MedNexa error: {}",
                ex.getClass().getSimpleName());

        return buildResponse(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "INTERNAL_SERVER_ERROR",
                "Something went wrong. Please try again later."
        );
    }

    // Inspect nested exception causes
    private boolean hasCause(
            Throwable throwable,
            Class<? extends Throwable> type) {

        Throwable current = throwable;

        while (current != null) {

            if (type.isInstance(current)) {
                return true;
            }

            if (current.getCause() == current) {
                break;
            }

            current = current.getCause();
        }

        return false;
    }
}