package com.medcore.backend.ai;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record DepartmentResponse(

        @NotBlank(message = "Department cannot be empty")
        String department,

        @NotNull(message = "Availability status is required")
        Boolean available,

        @NotBlank(message = "Message cannot be empty")
        String message

) {}
