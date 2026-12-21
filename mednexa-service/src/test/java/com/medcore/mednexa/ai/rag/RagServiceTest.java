package com.medcore.mednexa.ai.rag;

import com.medcore.mednexa.ai.AiTokenService;
import com.medcore.mednexa.ai.VectorSearchService;
import com.medcore.mednexa.security.CurrentUserService;
import com.google.genai.errors.ServerException;

import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.document.Document;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.List;

import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;

class RagServiceTest {

    private final ChatClient chatClient =
            mock(ChatClient.class, RETURNS_DEEP_STUBS);

    private final VectorSearchService vectorSearchService =
            mock(VectorSearchService.class);

    private final ChatMemory chatMemory =
            mock(ChatMemory.class);

    private final QueryRewritingService queryRewritingService =
            mock(QueryRewritingService.class);

    private final CurrentUserService currentUserService =
            mock(CurrentUserService.class, RETURNS_DEEP_STUBS);

    private final AiTokenService aiTokenService =
            mock(AiTokenService.class);

    private final RagService ragService = new RagService(
            chatClient,
            vectorSearchService,
            chatMemory,
            queryRewritingService,
            currentUserService,
            aiTokenService
    );

    // Common test setup

    private void setupRequest(String question, List<Document> documents) {

        when(currentUserService.getCurrentUser().getUserId())
                .thenReturn(1L);

        when(chatMemory.get(anyString()))
                .thenReturn(List.of());

        when(queryRewritingService.rewrite(question, List.of()))
                .thenReturn(question);

        when(vectorSearchService.searchPdfByHospital(question, 101L))
                .thenReturn(documents);
    }

    // Mock Gemini response

    private void mockAiResponse(String answer) {

        ChatResponse chatResponse = new ChatResponse(
                List.of(new Generation(
                        new AssistantMessage(answer)))
        );

        when(chatClient.prompt()
                .system(anyString())
                .messages(anyList())
                .user(anyString())
                .call()
                .chatResponse())
                .thenReturn(chatResponse);
    }

    // Test 1: Fallback without documents

    @Test
    void shouldReturnFallbackWhenNoDocumentsFound() {

        String question = "What are the OPD timings?";

        setupRequest(question, List.of());

        mockAiResponse("[GROUNDED] OPD opens at 9 AM.");

        RagResponse response =
                ragService.generateAnswer(question, 101L, "test-1");

        assertEquals(
                "I'm sorry, this information is not available "
                        + "in the hospital documents.",
                response.answer()
        );

        assertTrue(response.sources().isEmpty());
    }

    // Test 2: Successful grounded answer with sources

    @Test
    void shouldReturnAnswerWithSources() {

        String question = "What is the OPD fee?";
        String answer = "The OPD fee is Rs. 500.";

        Document document = new Document(
                answer,
                Map.of(
                        "documentId", "doc-1",
                        "file_name", "hospital-policy.pdf",
                        "page_number", 1
                )
        );

        setupRequest(question, List.of(document));

        mockAiResponse("[GROUNDED] " + answer);

        RagResponse response =
                ragService.generateAnswer(question, 101L, "test-2");

        assertEquals(answer, response.answer());

        assertEquals(1, response.sources().size());

        assertEquals(
                "hospital-policy.pdf",
                response.sources().get(0).fileName()
        );

        verify(chatMemory).add(
                eq("101:1:test-2"), anyList()
        );
    }

    // Test 3: Tenant-scoped document retrieval

    @Test
    void shouldSearchOnlyCurrentHospital() {

        String question = "What is the OPD fee?";

        setupRequest(question, List.of());

        mockAiResponse(
                "[GENERAL] This information is unavailable."
        );

        ragService.generateAnswer(question, 101L, "test-3");

        verify(vectorSearchService)
                .searchPdfByHospital(question, 101L);

        verifyNoMoreInteractions(vectorSearchService);
    }

    // Test 4: User-level chat memory isolation

    @Test
    void shouldKeepUserChatMemorySeparate() {

        String question = "What is the OPD fee?";

        setupRequest(question, List.of());

        when(currentUserService.getCurrentUser().getUserId())
                .thenReturn(1L, 2L);

        mockAiResponse(
                "[GENERAL] This information is unavailable."
        );

        ragService.generateAnswer(question, 101L, "chat-1");

        ragService.generateAnswer(question, 101L, "chat-1");

        verify(chatMemory).get("101:1:chat-1");
        verify(chatMemory).get("101:2:chat-1");

        verify(chatMemory).add(
                eq("101:1:chat-1"), anyList()
        );

        verify(chatMemory).add(
                eq("101:2:chat-1"), anyList()
        );
    }

    // Test 5: Empty AI response protection

    @Test
    void shouldRejectEmptyAiResponse() {

        String question = "What is the OPD fee?";

        setupRequest(
                question,
                List.of(new Document("OPD fee is Rs. 500"))
        );

        mockAiResponse("");

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> ragService.generateAnswer(
                        question, 101L, "test-5")
        );

        assertEquals(
                HttpStatus.BAD_GATEWAY,
                ex.getStatusCode()
        );

        verify(chatMemory, never())
                .add(anyString(), anyList());
    }

    // Test 6: Input token budget protection

    @Test
    void shouldRejectOversizedTokenBudget() {

        String question = "What is the OPD fee?";
        String context = "Hospital policy content";

        setupRequest(
                question,
                List.of(new Document(context))
        );

        when(aiTokenService.countTokens(question))
                .thenReturn(10);

        when(aiTokenService.countTokens(
                contains("Retrieved hospital context:")
        )).thenReturn(9000);

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> ragService.generateAnswer(
                        question, 101L, "test-6")
        );

        assertEquals(
                HttpStatus.PAYLOAD_TOO_LARGE,
                ex.getStatusCode()
        );

        verifyNoInteractions(chatClient);

        verify(chatMemory, never())
                .add(anyString(), anyList());
    }

    // Test 7: AI provider failure

    @Test
    void shouldPropagateProviderFailure() {

        String question = "What is the OPD fee?";

        setupRequest(
                question,
                List.of(new Document("OPD fee is Rs. 500"))
        );

        ServerException providerException =
                mock(ServerException.class);

        when(chatClient.prompt()
                .system(anyString())
                .messages(anyList())
                .user(anyString())
                .call()
                .chatResponse())
                .thenThrow(providerException);

        assertThrows(
                ServerException.class,
                () -> ragService.generateAnswer(
                        question, 101L, "test-7")
        );

        verify(chatMemory, never())
                .add(anyString(), anyList());
    }

    // Test 8: Casual conversation without documents

    @Test
    void shouldAllowGeneralConversationWithoutDocuments() {

        String question = "Hello";

        setupRequest(question, List.of());

        mockAiResponse("[GENERAL] Hello! How can I help you?");

        RagResponse response =
                ragService.generateAnswer(question, 101L, "test-8");

        assertEquals(
                "Hello! How can I help you?",
                response.answer()
        );

        assertTrue(response.sources().isEmpty());

        verify(chatMemory).add(
                eq("101:1:test-8"), anyList()
        );
    }

    // Test 9: Invalid response marker protection

    @Test
    void shouldRejectInvalidResponseMarker() {

        String question = "What is the OPD fee?";

        setupRequest(question, List.of());

        mockAiResponse("The OPD fee is Rs. 500.");

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> ragService.generateAnswer(
                        question, 101L, "test-9")
        );

        assertEquals(
                HttpStatus.BAD_GATEWAY,
                ex.getStatusCode()
        );

        verify(chatMemory, never())
                .add(anyString(), anyList());
    }
}