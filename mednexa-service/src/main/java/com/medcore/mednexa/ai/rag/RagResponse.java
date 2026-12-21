package com.medcore.mednexa.ai.rag;

import java.util.List;

public record RagResponse(
        String answer,
        List<RagSource> sources
) {
    public RagResponse(String answer) {
        this(answer, List.of());
    }
}