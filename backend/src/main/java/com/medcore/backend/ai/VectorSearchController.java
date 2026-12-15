package com.medcore.backend.ai;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;
import org.springframework.ai.document.Document;

import java.util.List;

@RestController
@RequestMapping("/api/ai/vector")
@Profile("dev")
@ConditionalOnProperty(
    prefix = "app.vectorstore",
    name = "enabled",
    havingValue = "true",
    matchIfMissing = true
)
public class VectorSearchController {

    private final VectorSearchService vectorSearchService;

    public VectorSearchController(
            VectorSearchService vectorSearchService) {
        this.vectorSearchService = vectorSearchService;
    }

    @PostMapping("/documents")
    public String addDocuments() {
        vectorSearchService.addDocuments();
        return "Documents stored successfully";
    }

    @GetMapping("/search")
    public List<Document> search(@RequestParam String query) {
        return vectorSearchService.search(query);
    }

    @GetMapping("/search/hospital")
    public List<Document> searchByHospital(
            @RequestParam String query,
            @RequestParam Long hospitalId) {

        return vectorSearchService.searchByHospital(
                query, hospitalId);
    }
}