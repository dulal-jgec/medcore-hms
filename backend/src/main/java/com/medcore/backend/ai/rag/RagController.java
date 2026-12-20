package com.medcore.backend.ai.rag;

import com.medcore.common.security.TenantContextService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import com.medcore.backend.ai.AiRateLimitService;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/ai/rag")
@Profile("dev")
@ConditionalOnProperty(
        prefix = "app.vectorstore",
        name = "enabled",
        havingValue = "true",
        matchIfMissing = true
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

    checkRateLimit();

    return ragService.generateAnswer(
            request.question(),
            tenantContextService.getCurrentHospitalId(),
            request.conversationId()
    );
}

@PostMapping("/advisor/chat")
public RagResponse advisorChat(
        @Valid @RequestBody RagRequest request) {

    checkRateLimit();

    return advisorRagService.generateAnswer(
            request.question(),
            tenantContextService.getCurrentHospitalId()
    );
}

@PostMapping("/advanced/chat")
public RagResponse advancedChat(
        @Valid @RequestBody RagRequest request) {

    checkRateLimit();

    return advisorRagService.generateAdvancedAnswer(
            request.question(),
            tenantContextService.getCurrentHospitalId()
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