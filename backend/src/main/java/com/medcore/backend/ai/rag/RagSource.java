package com.medcore.backend.ai.rag;

public record RagSource(
        String documentId,
        String fileName,
        Integer pageNumber
) {}