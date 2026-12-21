package com.medcore.mednexa.ai;

import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;

import java.util.List;

@Service
@ConditionalOnProperty(
        prefix = "app.vectorstore",
        name = "enabled",
        havingValue = "true",
        matchIfMissing = false
)
public class VectorSearchService {

    @Value("${app.ai.rag.top-k:5}")
    private int topK;

    @Value("${app.ai.rag.similarity-threshold:0.50}")
    private double similarityThreshold;

    private final VectorStore vectorStore;

    public VectorSearchService(VectorStore vectorStore) {
        this.vectorStore = vectorStore;
    }

    public List<Document> searchPdfByHospital(
            String query, Long hospitalId) {

        if (hospitalId == null) {
            throw new IllegalArgumentException(
                    "Hospital ID is required"
            );
        }

        return vectorStore.similaritySearch(
                SearchRequest.builder()
                        .query(query)
                        .topK(topK)
                        .similarityThreshold(similarityThreshold)
                        .filterExpression(
                                "hospitalId == " + hospitalId +
                                " && file_name != ''"
                        )
                        .build()
        );
    }
}