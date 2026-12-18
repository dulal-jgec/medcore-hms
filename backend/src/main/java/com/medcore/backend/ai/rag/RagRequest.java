package com.medcore.backend.ai.rag;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record RagRequest(

        @NotBlank
        @Size(max = 2000)
        String question,

        @NotNull
        @Positive
        Long hospitalId

) {}