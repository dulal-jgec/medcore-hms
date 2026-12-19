# RAG Source Attribution

## Implementation

Added source attribution to all three RAG implementations:

- Manual RAG
- QuestionAnswerAdvisor
- RetrievalAugmentationAdvisor

Created RagSource DTO and updated RagResponse to include document ID, filename and page number.

## Technical Improvements

- Extracted metadata directly from retrieved documents.
- Removed duplicate sources using distinct().
- Accessed advisor documents through ChatClientResponse.
- Avoided additional vector searches.
- Returned empty sources for recognized fallback responses.

## Advisor Context Keys

| Advisor | Context Key |
|---|---|
| QuestionAnswerAdvisor | qa_retrieved_documents |
| RetrievalAugmentationAdvisor | rag_document_context |

## Testing

Tested relevant questions, unavailable information and empty retrieval scenarios.

## Limitations

Retrieved sources do not guarantee answer grounding. Robust fallback validation, metadata validation and tenant authorization remain pending.