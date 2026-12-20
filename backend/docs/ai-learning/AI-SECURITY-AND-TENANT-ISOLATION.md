# AI Security and Tenant Isolation

## Objective

Secure the MedCore RAG chatbot and PDF ingestion pipeline against unauthorized access, cross-tenant data leakage and excessive API usage.

## Problems and Solutions

| Problem | Solution |
|---|---|
| Client-controlled hospital ID | Derive hospital ID from TenantContextService |
| Shared conversation memory | Use hospitalId:userId:conversationId |
| Unauthorized PDF uploads | Hospital Admin authorization |
| Direct vector search bypass | Remove VectorSearchController |
| Unrestricted learning endpoints | Remove AiController |
| Unnecessary PDF debugging APIs | Remove extraction and chunking endpoints |
| Inactive users with valid JWT | Check userDetails.isEnabled() |
| Prompt injection | Strengthen system prompt instructions |
| Excessive AI requests | Redis-based user-level rate limiting |
| Invalid PDF uploads | Validate MIME type, file signature and empty files |
| Oversized uploads | Configure multipart size limits |

## Rate Limiting

- AI chat: 15 requests per minute per user across all RAG endpoints.
- PDF ingestion: 2 requests per minute per user.
- Reuse the existing atomic Redis Lua script.
- Return HTTP 429 when limits are exceeded.

## PDF Protection

- Maximum file size: 5 MB.
- Maximum multipart request size: 6 MB.
- Verify the PDF signature.
- Return HTTP 400 for basic file validation failures.
- Return HTTP 413 for oversized uploads.

## Key Learnings

- Authentication vs authorization.
- BOLA and IDOR vulnerabilities.
- Multi-tenant data isolation.
- User-level conversation isolation.
- Direct and indirect prompt injection.
- Redis-based rate limiting.
- AI data privacy and API security.

## Limitations and Future Improvements

- Document visibility classification is deferred.
- Only synthetic patient-facing documents should be uploaded.
- Prompt instructions cannot guarantee injection prevention.
- Provider-level quota management remains pending.
- Automated security testing and production validation remain pending.

## Conclusion

The AI module has been hardened through backend authorization, tenant-scoped retrieval, conversation isolation, rate limiting and PDF validation. Production readiness requires further testing and validation.