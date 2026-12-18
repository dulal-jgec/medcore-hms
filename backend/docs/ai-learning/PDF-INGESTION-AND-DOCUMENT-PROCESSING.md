# PDF Ingestion and Document Processing

## Overview

Implemented a PDF ingestion pipeline for the MedCore Hospital Management System using Spring AI, Gemini Embeddings and PostgreSQL with pgvector.

## Technologies

- Java 21 and Spring Boot
- Spring AI
- PagePdfDocumentReader
- TokenTextSplitter
- Google Gemini Embedding Model
- PostgreSQL and pgvector

## Ingestion Pipeline

PDF Upload → Text Extraction → Text Cleaning → Chunking → Overlap → Metadata Enrichment → Embedding Generation → Vector Storage

## Key Implementations

- Extracted text from uploaded PDFs using `PagePdfDocumentReader`.
- Removed unnecessary horizontal whitespace while preserving line breaks.
- Implemented token-based chunking with a target size of 200 tokens.
- Added custom 20-word overlap between chunks belonging to the same parent document.
- Enriched chunks with hospital and document identifiers.
- Generated and stored 3072-dimensional embeddings using `VectorStore.add()`.
- Reused existing hospital-filtered semantic search.

## Metadata

| Field | Purpose |
|---|---|
| hospitalId | Hospital-specific retrieval |
| documentId | Identify all chunks of an uploaded PDF |
| parent_document_id | Identify the parent document |
| chunk_index | Chunk position |
| total_chunks | Number of chunks in the parent document |
| page_number | Original PDF page |
| file_name | Source filename |

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/ai/pdf/extract | Extract PDF text |
| POST | /api/ai/pdf/chunks | Generate document chunks |
| POST | /api/ai/pdf/ingest | Process and store PDF |
| GET | /api/ai/vector/search/hospital | Hospital-filtered semantic search |

## Problems and Solutions

### Excessive whitespace

PDF extraction produced unnecessary spaces and tabs.

**Solution:** Normalize horizontal whitespace before chunking.

### Context loss at chunk boundaries

Token-based chunking split some sentences across multiple chunks.

**Solution:** Added custom word-based overlap between adjacent chunks.

### Empty semantic search results

A relevant refund-policy chunk received a similarity score of approximately 0.517, below the configured threshold of 0.6.

**Solution:** Temporarily lowered the threshold to 0.0 for debugging and identified the relevant result. Selected 0.51 for further local experiments.

The threshold requires evaluation across multiple queries before production use.

### Environment-specific vector store dependency

The local vector database is unavailable in the Render environment.

**Solution:** Applied `@Profile("dev")` and `@ConditionalOnProperty` to the PDF ingestion components to support environment-specific activation.

## Verification

- Successfully extracted a synthetic hospital policy PDF.
- Generated three chunks with unique IDs.
- Verified shared document and hospital metadata.
- Confirmed all three embeddings had 3072 dimensions in PostgreSQL.
- Retrieved the relevant refund-policy chunk through semantic search after threshold debugging.

## Current Limitations

- Token-based chunking does not guarantee topic-specific chunks.
- Custom overlap uses words rather than tokens and increases final chunk size.
- Duplicate upload handling is not implemented.
- Hospital IDs are supplied directly for local testing; production requires authenticated tenant authorization.
- Retrieval threshold tuning and broader testing remain necessary.
- LLM-based answer generation using retrieved context is not yet implemented.

## Next Phase

Implement Retrieval-Augmented Generation (RAG) using retrieved PDF content as grounded context for the LLM.