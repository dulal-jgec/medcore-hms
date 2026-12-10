package com.medcore.backend.ai;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final AiService aiService;

    public AiController(AiService aiService) {
        this.aiService = aiService;
    }

    @PostMapping("/chat")
    public DepartmentResponse chat(@Valid @RequestBody AiRequest request) {
        return aiService.generateResponse(request.question());
    }
}