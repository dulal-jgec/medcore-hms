package com.medcore.mednexa.ai;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class AiTokenServiceTest {

    private final AiTokenService service =
            new AiTokenService();

    @Test
    void shouldReturnZeroForEmptyText() {

        int result = service.countTokens("");

        assertEquals(0, result);
    }

    @Test
    void shouldReturnPositiveTokensForValidText() {

        int result = service.countTokens(
                "What are the OPD timings?");

        assertTrue(result > 0);
    }
}
