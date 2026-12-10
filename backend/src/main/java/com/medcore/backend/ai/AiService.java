
package com.medcore.backend.ai;

import java.util.Map;
import java.util.Set;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Validator;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.prompt.PromptTemplate;
import org.springframework.stereotype.Service;

@Service
public class AiService {

    private final ChatClient chatClient;
    private final Validator validator;

    public AiService(ChatClient chatClient, Validator validator) {
        this.chatClient = chatClient;
        this.validator = validator;
    }

    public DepartmentResponse generateResponse(String question) {

        PromptTemplate promptTemplate = new PromptTemplate("""
                Answer the following hospital operations question.

                Return the response with these fields:
                - department
                - available
                - message

                Question: {question}
                """);

        String userPrompt = promptTemplate.render(
                Map.of("question", question)
        );

        DepartmentResponse response = chatClient.prompt()
                .system("""
                        You are MedCore Hospital Operations Assistant.
                        Do not invent hospital-specific information.
                        If information is unavailable, clearly state that.
                        Never provide medical diagnosis or treatment advice.
                        """)
                .user(userPrompt)
                .call()
                .entity(DepartmentResponse.class);

        Set<ConstraintViolation<DepartmentResponse>> errors =
                validator.validate(response);

        if (!errors.isEmpty()) {
            throw new ConstraintViolationException(errors);
        }

        return response;
    }
}
