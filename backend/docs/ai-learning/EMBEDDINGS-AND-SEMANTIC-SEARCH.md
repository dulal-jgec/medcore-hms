# Embeddings and Semantic Search in MedCore

## Objective
Learn how to generate text embeddings with Spring AI and Gemini, calculate cosine similarity, and retrieve relevant synthetic hospital documents.

## Implementation
- `EmbeddingService`: generates `float[]` embeddings using `EmbeddingModel.embed(text)` and compares vectors using cosine similarity.
- `SimilarityRequest`: validates two input strings.
- `SemanticSearchService`: compares substring-based keyword search with semantic ranking over four synthetic documents.
- `SearchResult`: contains a document and its similarity score.
- `AiController`: exposes embedding, similarity, keyword search and semantic search endpoints.

## Verified embedding dimension
The backend console reported `Vector Dimension: 3072`. Future vector storage must match the configured embedding output dimension.

## Cosine similarity
Cosine similarity = dot product / (norm A × norm B). The implementation checks matching dimensions and nonzero norms.

| Experiment | Observed score |
|---|---:|
| Identical sentences | 0.9999999999999998 |
| Similar sentences | 0.7509345190249774 |
| Different sentences | 0.5219672984307849 |

Floating-point rounding explains the near-one identical score. Similarity is not a probability.

## Semantic search experiment
Query: `Schedule a physician visit`

| Document | Observed score |
|---|---:|
| Patients can book doctor appointments online. | 0.6944601449453998 |
| Patients must cancel appointments 24 hours in advance. | 0.6181145434962338 |
| Hospital bills can be paid through online payment. | 0.5781518810038327 |
| Users can reset their password using email verification. | 0.4978597855384445 |

The relevant appointment document ranked first despite different vocabulary. Keyword search for `physician` is expected to return no matches, while `doctor` is expected to return the appointment document. Actual keyword endpoint responses have not been supplied.

## Problems and solutions
- Exact substring matching misses synonyms: use embedding-based semantic ranking.
- Floating-point arithmetic may produce a score slightly below one for identical vectors: compare approximately rather than requiring exact equality.
- Repeated embedding generation is inefficient: the current four-document experiment invokes the embedding model eight times per search. Future retrieval should embed the query once and store precomputed document vectors.
- Irrelevant documents are still returned: evaluate topK and similarity thresholds in the RAG phase rather than selecting a universal threshold from a small dataset.

## Limitations and next steps
This is a learning implementation, not production retrieval. The documents are synthetic, not real hospital policies. Keep endpoints authenticated, do not send real patient data, and never commit API keys. Next, investigate pgvector storage, dimensional compatibility, indexing constraints, and metadata filtering. Tenant isolation must be enforced by backend authorization and retrieval filters.
