package com.medcore.backend.ai.rag;

import jakarta.validation.constraints.*;

public record RagRequest(

        @NotBlank
        @Size(max = 2000)
        String question,

        @NotNull
        @Positive
        Long hospitalId,

        @Size(max = 100)
        String conversationId

) {}