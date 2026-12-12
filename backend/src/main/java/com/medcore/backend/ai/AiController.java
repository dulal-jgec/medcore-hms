package com.medcore.backend.ai;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/ai")
public class AiController {

	private final AiService aiService;
	private final EmbeddingService embeddingService;
	private final SemanticSearchService semanticSearchService;

	public AiController(
	        AiService aiService,
	        EmbeddingService embeddingService,
	        SemanticSearchService semanticSearchService) {

	    this.aiService = aiService;
	    this.embeddingService = embeddingService;
	    this.semanticSearchService = semanticSearchService;
	}

    @PostMapping("/chat")
    public DepartmentResponse chat(@Valid @RequestBody AiRequest request) {
        return aiService.generateResponse(request.question());
    }

    @PostMapping("/embedding")
    public ResponseEntity<float[]> generateEmbedding(
            @RequestBody String text) {

        float[] embedding = embeddingService.generateEmbedding(text);
        
        System.out.println("Vector Dimension: " + embedding.length);


        return ResponseEntity.ok(embedding);
    }
    
    @PostMapping("/similarity")
    public ResponseEntity<Double> compareSimilarity(
            @Valid @RequestBody SimilarityRequest request) {

        double similarity = embeddingService.compareSimilarity(
                request.text1(),
                request.text2()
        );

        return ResponseEntity.ok(similarity);
    }
    
    @GetMapping("/search/keyword")
    public ResponseEntity<List<String>> keywordSearch(
            @RequestParam String query) {

        return ResponseEntity.ok(
                semanticSearchService.keywordSearch(query)
        );
    }
    
    @GetMapping("/search/semantic")
    public ResponseEntity<List<SearchResult>> semanticSearch(
            @RequestParam String query) {

        return ResponseEntity.ok(
                semanticSearchService.semanticSearch(query)
        );
    }
}
