# Spring AI RAG Advisors

## Implementation

Implemented two advisor-based RAG approaches alongside the existing manual RAG pipeline:

- QuestionAnswerAdvisor: Automatic retrieval and prompt augmentation.
- RetrievalAugmentationAdvisor: Modular and customizable RAG pipeline.
- Hospital-specific and PDF-specific metadata filtering.

## Dependencies

- spring-ai-advisors-vector-store
- spring-ai-rag

## Problems and Solutions

| Problem | Solution |
|---|---|
| Filter.Expression type mismatch | Used FilterExpressionBuilder |
| Inconsistent fallback responses | Improved system prompt instructions |

## Testing

Successfully tested relevant questions, unavailable information and unknown hospital IDs.

## Conclusion

Manual RAG remains the primary implementation because it provides direct control and avoids unnecessary LLM calls when retrieval is empty. Advisor implementations are retained for learning and comparison.

Production tenant authorization and response validation remain pending.