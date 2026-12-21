package com.medcore.mednexa.ai.rag;

public record RagSource(
        String documentId,
        String fileName,
        Integer pageNumber
) {}