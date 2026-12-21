package com.medcore.backend.ai;

public record UploadedDocumentResponse(
        String documentId,
        String fileName,
        long totalChunks
) {
}