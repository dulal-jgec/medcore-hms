package com.medcore.mednexa.ai;

import com.medcore.mednexa.ratelimit.RateLimitService;
import com.medcore.mednexa.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;

@Service
@RequiredArgsConstructor
public class AiRateLimitService {

    @Value("${app.ai.rate-limit.global-chat:10}")
    private int globalChatLimit;

    @Value("${app.ai.rate-limit.global-pdf:2}")
    private int globalPdfLimit;

    private final RateLimitService rateLimitService;
    private final CurrentUserService currentUserService;

    public boolean allowChat() {

        String userId = currentUserService
                .getCurrentUser()
                .getUserId()
                .toString();

        return rateLimitService.isAllowed(
                    userId, "ai_chat", 15)
                && rateLimitService.isAllowed(
                    "global", "ai_chat", globalChatLimit);
    }

    public boolean allowPdfUpload() {

        String userId = currentUserService
                .getCurrentUser()
                .getUserId()
                .toString();

        return rateLimitService.isAllowed(
                    userId, "ai_pdf", 2)
                && rateLimitService.isAllowed(
                    "global", "ai_pdf", globalPdfLimit);
    }
}