package com.medcore.mednexa.ai.rag;

import com.medcore.mednexa.security.TenantContextService;
import com.medcore.mednexa.ai.AiRateLimitService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/ai/rag")
@ConditionalOnProperty(
        prefix = "app.vectorstore",
        name = "enabled",
        havingValue = "true",
        matchIfMissing = false
)
@RequiredArgsConstructor
@PreAuthorize("""
        hasAnyRole(
            'HOSPITAL_ADMIN',
            'DOCTOR',
            'NURSE',
            'RECEPTIONIST',
            'LAB_TECHNICIAN',
            'PHARMACIST',
            'ACCOUNTANT',
            'PATIENT'
        )
        """)
public class RagController {

    private final RagService ragService;
    private final AdvisorRagService advisorRagService;
    private final TenantContextService tenantContextService;
    private final AiRateLimitService aiRateLimitService;

    @PostMapping("/chat")
    public RagResponse chat(
            @Valid @RequestBody RagRequest request) {

        Long hospitalId =
                tenantContextService.getCurrentHospitalId();

        checkRateLimit();

        return ragService.generateAnswer(
                request.question(),
                hospitalId,
                request.conversationId()
        );
    }

    @PostMapping("/advisor/chat")
    public RagResponse advisorChat(
            @Valid @RequestBody RagRequest request) {

        Long hospitalId =
                tenantContextService.getCurrentHospitalId();

        checkRateLimit();

        return advisorRagService.generateAnswer(
                request.question(),
                hospitalId
        );
    }

    @PostMapping("/advanced/chat")
    public RagResponse advancedChat(
            @Valid @RequestBody RagRequest request) {

        Long hospitalId =
                tenantContextService.getCurrentHospitalId();

        checkRateLimit();

        return advisorRagService.generateAdvancedAnswer(
                request.question(),
                hospitalId
        );
    }

    private void checkRateLimit() {

        if (!aiRateLimitService.allowChat()) {

            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "AI request limit exceeded. Try again later."
            );
        }
    }
}