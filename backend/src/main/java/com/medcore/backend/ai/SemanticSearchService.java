package com.medcore.backend.ai;

import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class SemanticSearchService {

    private final EmbeddingService embeddingService;

    public SemanticSearchService(
            EmbeddingService embeddingService) {
        this.embeddingService = embeddingService;
    }

    private final List<String> documents = List.of(
            "Patients can book doctor appointments online.",
            "Hospital bills can be paid through online payment.",
            "Patients must cancel appointments 24 hours in advance.",
            "Users can reset their password using email verification."
    );
    
    public List<String> keywordSearch(String keyword) {

        return documents.stream()
                .filter(doc -> doc.toLowerCase()
                        .contains(keyword.toLowerCase()))
                .toList();
    }
    
    public List<SearchResult> semanticSearch(String query) {

        return documents.stream()
                .map(doc -> new SearchResult(
                        doc,
                        embeddingService.compareSimilarity(query, doc)
                ))
                .sorted((a, b) -> Double.compare(
                        b.similarity(),
                        a.similarity()
                ))
                .toList();
    }
}