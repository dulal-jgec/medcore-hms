package com.medcore.backend.ai;

public record SearchResult(
        String document,
        double similarity
) {}