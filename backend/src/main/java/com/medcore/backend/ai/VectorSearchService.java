package com.medcore.backend.ai;

import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
@Profile("dev")
@ConditionalOnProperty(
    prefix = "app.vectorstore",
    name = "enabled",
    havingValue = "true",
    matchIfMissing = true
)
public class VectorSearchService {

    private final VectorStore vectorStore;

    public VectorSearchService(VectorStore vectorStore) {
        this.vectorStore = vectorStore;
    }

    public void addDocuments() {

        List<Document> documents = List.of(

            new Document(
                "Patients can book doctor appointments online.",
                Map.of("hospitalId", 101)
            ),

            new Document(
                "Hospital bills can be paid through online payment.",
                Map.of("hospitalId", 101)
            ),

            new Document(
                "Patients must cancel appointments 24 hours in advance.",
                Map.of("hospitalId", 102)
            ),

            new Document(
                "Users can reset their password using email verification.",
                Map.of("hospitalId", 102)
            )
        );

        vectorStore.add(documents);
    }

    public List<Document> search(String query) {

        SearchRequest request = SearchRequest.builder()
                .query(query)
                .topK(2)
                .build();

        return vectorStore.similaritySearch(request);
    }

    public List<Document> searchByHospital(
            String query, Long hospitalId) {

        SearchRequest request = SearchRequest.builder()
                .query(query)
                .topK(2)
                .similarityThreshold(0.51)
                .filterExpression("hospitalId == " + hospitalId)
                .build();

        return vectorStore.similaritySearch(request);
    }
}