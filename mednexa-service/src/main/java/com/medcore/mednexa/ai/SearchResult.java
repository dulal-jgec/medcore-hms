package com.medcore.mednexa.ai;

public record SearchResult(
        String document,
        double similarity
) {}