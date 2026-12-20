package com.medcore.backend.ai.rag;

import jakarta.validation.Valid;
import org.springframework.context.annotation.Profile;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ai/rag")
@Profile("dev")
@ConditionalOnProperty(
        prefix = "app.vectorstore",
        name = "enabled",
        havingValue = "true",
        matchIfMissing = true
)
public class RagController {

	private final RagService ragService;
	private final AdvisorRagService advisorRagService;

	public RagController(
	        RagService ragService,
	        AdvisorRagService advisorRagService) {

	    this.ragService = ragService;
	    this.advisorRagService = advisorRagService;
	}

	@PostMapping("/chat")
	public RagResponse chat(
	        @Valid @RequestBody RagRequest request) {

	    return ragService.generateAnswer(
	            request.question(),
	            request.hospitalId(),
	            request.conversationId()
	    );
	}
    
    @PostMapping("/advisor/chat")
    public RagResponse advisorChat(
            @Valid @RequestBody RagRequest request) {

        return advisorRagService.generateAnswer(
                request.question(),
                request.hospitalId()
        );
    }
    
    @PostMapping("/advanced/chat")
    public RagResponse advancedChat(
            @Valid @RequestBody RagRequest request) {

    	return advisorRagService.generateAdvancedAnswer(
                request.question(),
                request.hospitalId()
        );
    }
}