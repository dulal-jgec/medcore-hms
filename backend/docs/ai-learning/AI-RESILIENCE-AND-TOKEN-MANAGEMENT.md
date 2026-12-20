# AI Resilience and Token Management

## Objective

Improve the reliability, resource management and error handling of the MedCore AI chatbot.

## Implemented Features

### 1. Retry and Backoff Configuration

- Maximum retry attempts: 3
- Initial backoff: 1 second
- Backoff multiplier: 2
- Maximum backoff: 4 seconds
- Client error retries disabled in Spring AI configuration.

### 2. Provider Timeout Configuration

Configured a 30-second timeout through the Google GenAI client.

### 3. Global Exception Handling

- HTTP 503: AI provider unavailable or provider request rejected.
- HTTP 504: Detected provider socket timeout.
- HTTP 502: Empty or invalid AI response.
- HTTP 429: Application rate limit exceeded.
- HTTP 413: PDF or estimated input budget exceeded.

### 4. Token Management

- Implemented AiTokenService using JTokkitTokenCountEstimator.
- Maximum estimated input budget: 8,000 tokens.
- Maximum output tokens configured: 1,024.
- Trimmed old conversation history when the estimated budget was exceeded.
- Added token budget protection before query rewriting.
- Rejected oversized generation requests.

### 5. PDF Upload Protection

- Maximum file size: 5 MB.
- Maximum pages: 100.
- Maximum chunks: 1,000.
- Validation before vector storage and embedding generation.

### 6. AI Rate Limiting

| Operation | Per User/Minute | Global/Minute |
|---|---:|---:|
| Chat | 15 | 10 |
| PDF Upload | 2 | 2 |

Global limits are configurable through application-dev.yml.

### 7. Graceful Failure Handling

- Prevented empty AI answers from reaching users.
- Prevented empty answers from being stored in chat memory.
- Returned user-friendly provider error messages.

## Problems and Solutions

| Problem | Solution |
|---|---|
| Temporary provider failures | Retry and backoff configuration |
| Slow provider responses | Timeout configuration |
| Excessive prompt size | Token estimation and budget enforcement |
| Large PDF ingestion | Page and chunk restrictions |
| Shared provider quota exhaustion | Global application rate limiting |
| Empty AI responses | Response validation |

## Limitations and Pending Verification

- Token estimation is approximate and differs from Gemini's native tokenizer.
- Application rate limits do not measure actual provider calls or embedding consumption.
- Retry, timeout and exception propagation require runtime verification.
- Global limits must be adjusted according to actual provider quotas.
- PDF page validation currently occurs after extraction.
- Advisor-based RAG endpoints require equivalent token budget protection.
- Compilation and runtime test results are not yet documented.

## Conclusion

Implemented initial resilience and resource-management safeguards for the MedCore AI chatbot. Further testing and production validation are required.