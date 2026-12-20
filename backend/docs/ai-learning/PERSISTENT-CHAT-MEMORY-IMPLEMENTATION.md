# Persistent Chat Memory Implementation

## Objective

Implement persistent conversation memory for the MedCore Hospital Operations Assistant using Spring AI and PostgreSQL.

## Concepts Learned

- Stateless and stateful conversations
- Chat history vs chat memory
- MessageWindowChatMemory
- MessageChatMemoryAdvisor
- Conversation ID management
- JDBC-based memory persistence
- Hospital-level memory isolation

## Implementation

- Configured ChatMemory with a maximum window of 10 messages.
- Added conversationId to RagRequest.
- Integrated conversation memory into the Manual RAG pipeline.
- Implemented JdbcChatMemoryRepository using PostgreSQL.
- Configured automatic schema initialization in the development environment.
- Used hospitalId:conversationId as the memory key.

## Problems and Solutions

### Memory lost after application restart

Problem: In-memory storage loses conversation messages after restarting the application.

Solution: Replaced the in-memory repository with JdbcChatMemoryRepository.

### Unnecessary PDF context stored in memory

Problem: MessageChatMemoryAdvisor stored the entire augmented prompt, increasing token usage.

Solution: Implemented manual memory management to store only original user questions and assistant answers.

### Follow-up question retrieval failure

Problem: Context-dependent questions may fail because vector retrieval occurs before conversation memory is applied.

Planned solution: Query rewriting and retrieval optimization.

### Missing memory entries

Problem: Questions with no relevant retrieved documents return before reaching the memory storage operation.

Current behaviour: These exchanges are not persisted.

## Testing Results

- In-memory message storage: Passed
- Conversation isolation: Passed
- Clean message storage: Passed
- PostgreSQL persistence: Passed
- Application restart persistence: Passed
- Maximum message window eviction: Passed
- Hospital-level memory separation: Passed

## Pending Improvements

- Query rewriting
- User-level memory isolation
- Conversation ownership verification
- JWT-based authorization
- Production schema management using Flyway
- Privacy-safe memory management

## Conclusion

Successfully implemented persistent, window-based conversation memory in the Manual RAG pipeline. Hospital-level memory separation has been verified locally. Production authorization and retrieval improvements remain pending.