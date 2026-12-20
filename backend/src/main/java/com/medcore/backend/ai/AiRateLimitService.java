package com.medcore.backend.ai;

import com.medcore.common.ratelimit.RateLimitService;
import com.medcore.common.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AiRateLimitService {

    private final RateLimitService rateLimitService;
    private final CurrentUserService currentUserService;

    public boolean allowChat() {
        String userId = currentUserService
                .getCurrentUser().getUserId().toString();

        return rateLimitService.isAllowed(userId, "ai_chat", 15);
    }

    public boolean allowPdfUpload() {
        String userId = currentUserService
                .getCurrentUser().getUserId().toString();

        return rateLimitService.isAllowed(userId, "ai_pdf", 2);
    }
}