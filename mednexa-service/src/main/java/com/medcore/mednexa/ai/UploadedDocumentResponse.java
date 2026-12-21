package com.medcore.mednexa.ai;

public record UploadedDocumentResponse(
        String documentId,
        String fileName,
        long totalChunks
) {
}