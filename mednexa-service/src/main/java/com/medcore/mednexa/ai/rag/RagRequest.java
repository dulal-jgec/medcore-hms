package com.medcore.mednexa.ai.rag;

import jakarta.validation.constraints.*;

public record RagRequest(

        @NotBlank
        @Size(max = 2000)
        String question,

        @Size(max = 100)
        String conversationId

) {}