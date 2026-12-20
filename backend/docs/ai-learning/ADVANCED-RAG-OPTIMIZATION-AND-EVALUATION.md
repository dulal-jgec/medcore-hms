# Advanced RAG Optimization and Evaluation

## Objective

Improve the MedCore RAG pipeline's retrieval quality, conversational understanding, and answer consistency.

## Implementations

- Evaluated retrieval and generation quality.
- Optimized Top-K and similarity threshold.
- Experimented with chunk size and overlap.
- Verified hospital-level metadata filtering.
- Implemented QueryRewritingService using ChatClient and ChatMemory.
- Improved system prompts for grounded logical inference.
- Tested conversation isolation and unavailable information handling.

## Configuration

| Parameter | Previous | Current |
|---|---|---|
| Top-K | 2 | 5 |
| Similarity threshold | 0.51 | 0.50 |
| Target chunk size | 200 tokens | 100 tokens |
| Chunk overlap | 20 words | 10 words |

## Problems and Solutions

### Refund information was not retrieved
Reduced the similarity threshold from 0.51 to 0.50.

### Multi-topic questions returned incomplete answers
Increased Top-K to retrieve additional relevant chunks.

### Follow-up questions lacked context
Implemented query rewriting using conversation history.

### Inconsistent answers despite correct retrieval
Improved the system prompt to allow grounded logical conclusions and relevant partial information.

## Testing Results

- Query rewriting: Passed.
- Conversation isolation: Passed.
- Answer consistency: Passed in three repeated tests after prompt improvement.
- Unknown information handling: Passed.
- Hospital-level retrieval filtering: Passed.

## Limitations

- Configuration tuning was performed using synthetic hospital policies.
- Existing stored chunks retain their original chunk configuration.
- Broader regression testing is required.
- Production authorization and provider failure handling remain pending.

## Conclusion

The RAG pipeline now supports configurable retrieval, conversational query rewriting, and improved grounded answer generation.