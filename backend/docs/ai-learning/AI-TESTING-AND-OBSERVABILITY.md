# AI Testing and Observability

## Objective

Improve the reliability, testability and observability of the MedCore AI chatbot.

## Technologies Used

- JUnit 5
- Mockito
- Spring Boot Test
- SLF4J
- Spring AI ChatResponse
- Swagger

## Unit Testing

### AiTokenServiceTest

- Empty text token estimation.
- Valid text token estimation.

### AiRateLimitServiceTest

- Successful request within rate limits.
- Request rejection when the global limit is exceeded.

### RagServiceTest

- Fallback when no relevant documents are found.
- Successful answer generation with sources.
- Hospital ID forwarding during retrieval.
- User-level conversation memory key isolation.
- Empty AI response handling.
- Oversized input token budget rejection.
- AI provider failure propagation.

Total unit test cases: 11.

## Integration Testing

Manual integration scenarios using Swagger:

- Hospital policy question answering.
- Unknown information fallback.
- Tenant isolation.
- Conversation memory isolation.
- Rate limit enforcement.
- Provider failure handling.

## Observability

### Latency Monitoring

Used System.nanoTime() to measure AI answer-generation latency in milliseconds.

### Token Usage Monitoring

Replaced ChatClient.content() with ChatClient.chatResponse() to access response metadata.

Monitored:

- Estimated input tokens.
- Provider-reported prompt tokens.
- Completion tokens.
- Total tokens.

### Privacy-Safe Logging

New AI monitoring logs contain numerical metrics instead of raw questions, retrieved documents or conversation history.

## Problems and Solutions

| Problem | Solution |
|---|---|
| External API dependency during testing | Mockito |
| Unpredictable AI responses | Mocked responses for business logic tests |
| Missing response metadata | ChatResponse |
| Unknown AI latency | System.nanoTime() |
| Unknown token consumption | Provider usage metadata |
| Sensitive information in monitoring logs | Numerical metrics only |
| Outdated unit test mocks | Updated content() mocks to chatResponse() |

## Current Limitations

- Mocked tests do not establish actual LLM answer accuracy.
- Tenant isolation unit tests verify arguments and memory keys rather than database isolation.
- Monitoring covers successful answer generation, not the complete RAG pipeline.
- Automated integration testing and comprehensive privacy auditing remain future improvements.

## Conclusion

Implemented 11 AI unit test cases and initial observability features for MedCore, improving reliability, debugging and resource monitoring.