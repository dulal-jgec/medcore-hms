# RAG Pipeline Implementation

## Overview

Implemented a Retrieval-Augmented Generation (RAG) pipeline in MedCore HMS to generate hospital-specific answers using stored PDF policy documents.

## Technologies Used

- Spring Boot
- Spring AI
- Google Gemini
- PostgreSQL with pgvector
- Semantic Search
- Java 21

## RAG Workflow

1. Receive the user's question and hospital ID.
2. Generate the query embedding.
3. Retrieve relevant documents using tenant-filtered similarity search.
4. Combine retrieved documents into a context.
5. Augment the prompt with context and the user's question.
6. Generate a grounded response using Gemini.

## Package Structure

```text
com.medcore.backend.ai.rag
├── RagController.java
├── RagService.java
├── RagRequest.java
└── RagResponse.java
```

## API Endpoint

**POST `/api/ai/rag/chat`**

### Request

```json
{
  "question": "How long does it take to receive a refund?",
  "hospitalId": 101
}
```

### Example Response

```json
{
  "answer": "Approved refunds are processed within 7 working days."
}
```

## Problems and Solutions

| Problem | Solution |
|---|---|
| LLM lacks hospital-specific knowledge | Retrieve relevant PDF content |
| Hallucinated answers | Context-based prompting and system instructions |
| Empty retrieval results | Return fallback without calling the LLM |
| Cross-hospital retrieval | Filter documents using hospitalId |
| Unnecessary API consumption | Skip generation when context is empty |

## Testing Results

- Relevant policy question: Passed
- Unavailable information: Passed
- Unknown hospital ID: Passed

## Current Limitations

- Hospital ID is supplied through the request for local testing.
- Authenticated tenant authorization is pending.
- Retrieval thresholds require further optimization.
- Source attribution is not implemented.
- Prompt instructions cannot completely eliminate hallucinations.

## Conclusion

Successfully implemented and tested a basic end-to-end PDF-based RAG pipeline with context augmentation, tenant-filtered retrieval and grounded answer generation.