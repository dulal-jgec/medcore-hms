package com.medcore.backend.ai;

import org.springframework.ai.tokenizer.TokenCountEstimator;
import org.springframework.ai.tokenizer.JTokkitTokenCountEstimator;
import org.springframework.stereotype.Service;

@Service
public class AiTokenService {

    private final TokenCountEstimator estimator =
            new JTokkitTokenCountEstimator();

    public int countTokens(String text) {

        if (text == null || text.isBlank()) {
            return 0;
        }

        return estimator.estimate(text);
    }
}