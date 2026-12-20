package com.medcore.backend.ai.rag;

import com.medcore.backend.ai.AiTokenService;
import com.medcore.backend.ai.VectorSearchService;
import com.medcore.common.security.CurrentUserService;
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

    // Test 1: No relevant documents

    @Test
    void shouldReturnFallbackWhenNoDocumentsFound() {

        String question = "What are the OPD timings?";

        when(currentUserService.getCurrentUser().getUserId())
                .thenReturn(1L);

        when(chatMemory.get("101:1:test-1"))
                .thenReturn(List.of());

        when(queryRewritingService.rewrite(question, List.of()))
                .thenReturn(question);

        when(vectorSearchService.searchPdfByHospital(question, 101L))
                .thenReturn(List.of());

        RagResponse response =
                ragService.generateAnswer(question, 101L, "test-1");

        assertEquals(
                "No relevant hospital information found.",
                response.answer()
        );

        assertTrue(response.sources().isEmpty());

        verifyNoInteractions(chatClient);
    }

    // Test 2: Successful answer with sources

    @Test
    void shouldReturnAnswerWithSources() {

        String question = "What is the OPD fee?";
        String answer = "The OPD fee is Rs. 500.";

        when(currentUserService.getCurrentUser().getUserId())
                .thenReturn(1L);

        when(chatMemory.get("101:1:test-2"))
                .thenReturn(List.of());

        when(queryRewritingService.rewrite(question, List.of()))
                .thenReturn(question);

        Document document = new Document(
                "The OPD fee is Rs. 500.",
                Map.of(
                        "documentId", "doc-1",
                        "file_name", "hospital-policy.pdf",
                        "page_number", 1
                )
        );

        when(vectorSearchService.searchPdfByHospital(question, 101L))
                .thenReturn(List.of(document));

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

        RagResponse response =
                ragService.generateAnswer(question, 101L, "test-2");

        assertEquals(answer, response.answer());

        assertEquals(1, response.sources().size());

        assertEquals("hospital-policy.pdf",
                response.sources().get(0).fileName());

        verify(chatMemory).add(
                eq("101:1:test-2"), anyList());
    }

    // Test 3: Tenant-scoped document retrieval

    @Test
    void shouldSearchOnlyCurrentHospital() {

        String question = "What is the OPD fee?";

        when(currentUserService.getCurrentUser().getUserId())
                .thenReturn(1L);

        when(chatMemory.get("101:1:test-3"))
                .thenReturn(List.of());

        when(queryRewritingService.rewrite(question, List.of()))
                .thenReturn(question);

        when(vectorSearchService.searchPdfByHospital(question, 101L))
                .thenReturn(List.of());

        ragService.generateAnswer(question, 101L, "test-3");

        verify(vectorSearchService)
                .searchPdfByHospital(question, 101L);

        verifyNoMoreInteractions(vectorSearchService);
    }

    // Test 4: User-level chat memory isolation

    @Test
    void shouldKeepUserChatMemorySeparate() {

        String question = "What is the OPD fee?";

        when(currentUserService.getCurrentUser().getUserId())
                .thenReturn(1L, 2L);

        when(chatMemory.get(anyString()))
                .thenReturn(List.of());

        when(queryRewritingService.rewrite(question, List.of()))
                .thenReturn(question);

        when(vectorSearchService.searchPdfByHospital(question, 101L))
                .thenReturn(List.of());

        ragService.generateAnswer(question, 101L, "chat-1");

        ragService.generateAnswer(question, 101L, "chat-1");

        verify(chatMemory).get("101:1:chat-1");

        verify(chatMemory).get("101:2:chat-1");
    }

    // Test 5: Empty AI response protection

    @Test
    void shouldRejectEmptyAiResponse() {

        String question = "What is the OPD fee?";

        when(currentUserService.getCurrentUser().getUserId())
                .thenReturn(1L);

        when(chatMemory.get(anyString()))
                .thenReturn(List.of());

        when(queryRewritingService.rewrite(question, List.of()))
                .thenReturn(question);

        when(vectorSearchService.searchPdfByHospital(question, 101L))
                .thenReturn(List.of(
                        new Document("OPD fee is Rs. 500")
                ));

        ChatResponse chatResponse = new ChatResponse(
                List.of(new Generation(
                        new AssistantMessage("")))
        );

        when(chatClient.prompt()
                .system(anyString())
                .messages(anyList())
                .user(anyString())
                .call()
                .chatResponse())
                .thenReturn(chatResponse);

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

        when(currentUserService.getCurrentUser().getUserId())
                .thenReturn(1L);

        when(chatMemory.get(anyString()))
                .thenReturn(List.of());

        when(queryRewritingService.rewrite(question, List.of()))
                .thenReturn(question);

        when(vectorSearchService.searchPdfByHospital(question, 101L))
                .thenReturn(List.of(new Document(context)));

        when(aiTokenService.countTokens(question))
                .thenReturn(10);

        when(aiTokenService.countTokens(context))
                .thenReturn(9000);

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
    }

    // Test 7: AI provider failure

    @Test
    void shouldPropagateProviderFailure() {

        String question = "What is the OPD fee?";

        when(currentUserService.getCurrentUser().getUserId())
                .thenReturn(1L);

        when(chatMemory.get(anyString()))
                .thenReturn(List.of());

        when(queryRewritingService.rewrite(question, List.of()))
                .thenReturn(question);

        when(vectorSearchService.searchPdfByHospital(question, 101L))
                .thenReturn(List.of(
                        new Document("OPD fee is Rs. 500")
                ));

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
}