package com.medcore.backend.ai;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SimilarityRequest(

        @NotBlank(message = "Text1 cannot be empty")
        @Size(max = 2000)
        String text1,

        @NotBlank(message = "Text2 cannot be empty")
        @Size(max = 2000)
        String text2

) {}