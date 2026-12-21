package com.medcore.mednexa.ai;

import com.medcore.mednexa.ratelimit.RateLimitService;
import com.medcore.mednexa.security.CurrentUserService;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;

class AiRateLimitServiceTest {

    private final RateLimitService rateLimitService =
            mock(RateLimitService.class);

    private final CurrentUserService currentUserService =
            mock(CurrentUserService.class, RETURNS_DEEP_STUBS);

    @Test
    void shouldAllowChatWhenBothLimitsPermit() {

        AiRateLimitService service = new AiRateLimitService(
                rateLimitService, currentUserService);

        ReflectionTestUtils.setField(
                service, "globalChatLimit", 10);

        when(currentUserService.getCurrentUser().getUserId())
                .thenReturn(1L);

        when(rateLimitService.isAllowed("1", "ai_chat", 15))
                .thenReturn(true);

        when(rateLimitService.isAllowed("global", "ai_chat", 10))
                .thenReturn(true);

        assertTrue(service.allowChat());
    }
    
    @Test
    void shouldRejectChatWhenGlobalLimitExceeded() {

        AiRateLimitService service = new AiRateLimitService(
                rateLimitService, currentUserService);

        ReflectionTestUtils.setField(
                service, "globalChatLimit", 10);

        when(currentUserService.getCurrentUser().getUserId())
                .thenReturn(1L);

        when(rateLimitService.isAllowed("1", "ai_chat", 15))
                .thenReturn(true);

        when(rateLimitService.isAllowed("global", "ai_chat", 10))
                .thenReturn(false);

        assertFalse(service.allowChat());
    }
}
