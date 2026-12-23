# MedCore — Multi-Tenant Hospital Management System

MedCore is a full-stack, multi-tenant Hospital Management SaaS
application where multiple hospitals operate on a shared platform
while maintaining hospital-specific data isolation and access control.

Built with Java, Spring Boot, PostgreSQL and Next.js, the project
focuses on backend engineering, application security, transactional
consistency, asynchronous processing, database performance,
scalability and reliability.

I originally developed MedCore during my internship at Internmo
and continued improving its architecture independently, addressing
practical engineering problems beyond traditional CRUD operations.

The platform also includes **MedNexa AI**, an independently deployed,
multi-tenant RAG-based hospital knowledge assistant.

**Live Demo:** https://medcore-hms-eight.vercel.app

---

## Why this project is different

The primary challenge in MedCore is not simply managing hospital
records. It is managing multiple hospitals through a shared
application while maintaining appropriate security, consistency
and tenant boundaries.

For example:

> A doctor belonging to Hospital A must not be authorized to access
> patient records belonging to Hospital B.

Tenant isolation is therefore a core architectural requirement,
rather than an additional feature.

Beyond functional requirements, I worked on practical backend
engineering problems:

- What happens when an external email provider becomes unavailable?
- How should duplicate and concurrent requests be handled?
- How can database transactions remain consistent during failures?
- How can asynchronous events be processed without duplicate
  database effects?
- How can expensive database queries and cache operations be optimized?
- How should an application behave when a database read replica
  becomes unavailable?
- How can AI workloads operate within limited infrastructure resources?

These challenges influenced the technical decisions throughout
MedCore's development.

---

## Roles

| Role | What they do |
|---|---|
| Super Admin | Creates hospitals and hospital administrators across the platform |
| Hospital Admin | Manages hospital staff, departments, patients and administrative operations |
| Doctor | Manages appointments, schedules, medical records and prescriptions |
| Nurse | Manages assigned patients, vitals and medication rounds |
| Receptionist | Handles walk-in registration, appointments and queues |
| Accountant | Manages billing, payments and financial reports |
| Patient | Books appointments and accesses prescriptions, reports and bills |

Access control is enforced at the backend through authentication,
role-based authorization, tenant-scoped queries and resource
ownership validation, rather than relying only on frontend restrictions.

---

## Features

MedCore follows a feature-based backend organization, keeping
controllers, services, repositories, DTOs and business logic
within their respective functional modules.

- Authentication with JWT and refresh token rotation
- Hospital and Super Admin management
- Hospital administrator invitation and verification
- Department management
- Doctor management with schedules
- Patient management
- Appointment booking and status management
- Event-driven appointment activity tracking
- Medical records
- Prescriptions
- Pharmacy dispensing and inventory
- Billing and payments
- Lab orders and results
- Nurse, Receptionist and Accountant modules
- Administrative dashboards
- AI-powered hospital knowledge assistant
- Hospital-specific PDF knowledge management

---

## Architecture

```mermaid
flowchart TB
    Browser["Browser"] --> Next["Next.js Frontend - Vercel"]

    Next --> API["Spring Boot REST API - /api/v1"]
    Next --> AI["MedNexa AI Service - Render"]

    subgraph Backend["MedCore Backend - Render"]
        API --> Sec["Spring Security + JWT"]
        Sec --> Svc["Service Layer - Business Logic"]
        Svc --> Tenant["TenantContextService - Tenant Isolation"]
        Svc --> Outbox["Email Outbox + Scheduler"]
        Consumer["Appointment Activity Consumer"]
    end

    Tenant --> PG[("PostgreSQL - Railway")]
    Outbox --> PG
    Svc --> Redis[("Redis")]
    Outbox --> Mail["Email Provider"]
    Svc --> Cloud["Cloudinary - Images"]

    Svc -->|After Commit| Kafka["Apache Kafka"]
    Kafka --> Consumer
    Consumer --> PG

    AI --> PG
    AI --> Redis
    AI --> Vector[("PostgreSQL + pgvector")]
    AI --> Gemini["Google Gemini API"]
```

### Multi-tenant isolation flow

```mermaid
sequenceDiagram
    autonumber
    actor U as Hospital User
    participant API as REST API
    participant SEC as Security Filter
    participant T as TenantContextService
    participant SVC as Service
    participant DB as PostgreSQL

    U->>API: Request with JWT
    API->>SEC: Validate token
    SEC->>T: Resolve current hospital
    API->>SVC: Execute business logic
    SVC->>T: Get current hospital ID
    SVC->>DB: Query filtered by hospital ID
    DB-->>SVC: Hospital-specific data
    SVC-->>U: Response
```

Tenant isolation is enforced through authenticated user context,
hospital-scoped repository queries, role-based authorization
and resource ownership checks.

Tenant identifiers are also included in relevant Redis cache keys,
preventing unrelated hospitals from sharing cached results.

Soft deletion and restoration are supported for relevant
business entities.

### Email Outbox lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING: User created
    PENDING --> PROCESSING: Worker claims
    PROCESSING --> SENT: Email accepted by provider
    PROCESSING --> PENDING: Retry scheduled with backoff
    PROCESSING --> EXHAUSTED: 5 failures
    EXHAUSTED --> PENDING: Manual resend within attempt limit
    EXHAUSTED --> INVITATION_EXPIRED: Final attempt exhausted
    SENT --> [*]: Delivery processing completed
    INVITATION_EXPIRED --> [*]: Requires new invitation workflow
```

The outbox lifecycle is separate from account activation.
Receiving an invitation does not automatically activate the
administrator's account.

### Create Hospital Admin — transaction flow

```mermaid
sequenceDiagram
    autonumber
    actor SA as Super Admin
    participant SVC as SuperAdminServiceImpl
    participant DB as PostgreSQL

    SA->>SVC: Create Hospital Admin
    SVC->>SVC: Validate Super Admin and hospital
    SVC->>DB: Save user
    SVC->>DB: Save email_outbox record

    alt Transaction succeeds
        SVC->>DB: Commit
        SVC-->>SA: Success response
    else Transaction fails
        SVC->>DB: Rollback
        SVC-->>SA: Failure response
    end
```

---

## Backend concepts I worked on

The following concepts were implemented, investigated and
documented throughout MedCore's development.

Detailed technical notes are available in the
[backend/docs](https://github.com/dulal-jgec/medcore-hms/tree/main/backend/docs)
directory.

| Concept | Implementation | Documentation |
|---|---|---|
| Reliable Email Delivery | Transactional outbox, retries, exponential backoff, jitter, row-level locking and stale-job recovery | [email-delivery.md](https://github.com/dulal-jgec/medcore-hms/blob/main/backend/docs/email-delivery.md) |
| Idempotency | Database-backed idempotency keys, unique constraints and atomic conflict handling | [invitation-and-idempotency.md](https://github.com/dulal-jgec/medcore-hms/blob/main/backend/docs/invitation-and-idempotency.md) |
| Database Indexing | EXPLAIN ANALYZE, partial indexes, composite indexes and Flyway migrations | [database-indexing.md](https://github.com/dulal-jgec/medcore-hms/blob/main/backend/docs/database-indexing.md) |
| Transaction Management | Atomic user creation and email outbox persistence using @Transactional | [transaction-management-and-consistency.md](https://github.com/dulal-jgec/medcore-hms/blob/main/backend/docs/transaction-management-and-consistency.md) |
| Transaction Isolation | Practical PostgreSQL READ COMMITTED and REPEATABLE READ experiments | [transaction-isolation.md](https://github.com/dulal-jgec/medcore-hms/blob/main/backend/docs/transaction-isolation.md) |
| Rollback Testing | Integration tests verifying rollback during outbox persistence failure | [transaction-rollback.md](https://github.com/dulal-jgec/medcore-hms/blob/main/backend/docs/transaction-rollback.md) |
| N+1 Query Optimization | EntityGraph, fetch joins and batch fetching to eliminate unnecessary database queries | Repository implementations |

### Transactional Outbox and reliable email delivery

Sending an invitation email directly inside a business
transaction introduces a dependency on an external provider.

A provider failure should not leave the application in an
inconsistent business state.

MedCore addresses this using a persistent transactional outbox.

The user record and email outbox record are saved within the
same database transaction. A scheduled background worker
processes pending email jobs independently.

The implementation includes:

- PostgreSQL `FOR UPDATE SKIP LOCKED` for concurrent job claiming.
- Exponential backoff with retry intervals of 1, 2, 4 and 8 minutes.
- Random jitter to prevent synchronized retries.
- Maximum retry and invitation attempt limits.
- Recovery of stale processing jobs.
- Exhausted-job handling and controlled manual resend.
- Database-backed idempotency protection.

**Reliability trade-off:** External email delivery cannot be
guaranteed exactly once. If the application fails after the
provider accepts an email but before the database status is
updated, duplicate delivery remains possible.

The design focuses on durable processing, recoverability and
preventing duplicate business operations.

### Idempotency and concurrency control

Sensitive operations such as invitation resends must handle
duplicate requests caused by double-clicking, network retries
or concurrent API calls.

MedCore uses database-backed idempotency keys and unique
constraints instead of relying exclusively on application-level
existence checks.

Atomic PostgreSQL conflict handling using
`INSERT ... ON CONFLICT DO NOTHING` avoids the race condition
associated with separate existence-check and insertion operations
in the relevant workflows.

The project also incorporates transaction management,
optimistic locking, row-level locking and concurrency testing
where required.

### Database indexing and query optimization

Database optimization was based on actual query patterns
rather than adding indexes indiscriminately.

I investigated PostgreSQL execution plans using
`EXPLAIN` and `EXPLAIN ANALYZE`, identified inefficient queries
and introduced appropriate composite and partial indexes.

JPA `@EntityGraph`, fetch joins and batch fetching were used
to address N+1 query problems.

In the hospital administrator listing workflow, repeated
invitation lookups were replaced with a batch query.

For a test involving six administrators:

- Before optimization: 6 invitation lookup queries.
- After optimization: 1 batch invitation lookup query.
- Reduction: approximately 83% in invitation-related queries.

This measurement applies to invitation lookups, not the
total SQL query count of the complete API.

---

## Redis — Caching and API Rate Limiting

Redis was integrated to reduce repetitive database access,
protect selected APIs and improve resource management.

### Tenant-aware caching

Caching was implemented for frequently accessed application data,
including hospital listings, departments, doctors and
administrative dashboard statistics.

The caching implementation includes:

- Cache-aside-style access through Spring Cache.
- Hospital-specific cache keys.
- Targeted cache invalidation after database changes.
- Cache expiration and stale-data management.
- Tenant-specific eviction without unnecessarily clearing
  unrelated hospital caches.

One important optimization involved replacing broad
Redis `KEYS`-based eviction with incremental `SCAN` operations
and batched deletion.

This avoids relying on a single blocking enumeration of
a potentially large keyspace.

### API rate limiting

Redis-backed request counters are used to protect selected
endpoints against excessive requests.

An earlier implementation had a cross-endpoint counter
interference problem, where requests to one endpoint could
consume the allowance of another endpoint.

This was addressed using independent endpoint-specific
counter keys and expiration windows.

MedNexa extends this approach with atomic Redis Lua scripts
for global and per-user AI request limits.

---

## Apache Kafka — Event-Driven Architecture

Apache Kafka was introduced to separate appointment activity
tracking from the primary appointment transaction.

Instead of synchronously recording activity history inside
every appointment operation, MedCore publishes appointment
events that are processed by a dedicated consumer.

Supported events include appointment creation,
confirmation and cancellation.

### Event publication

Appointment events are published using Spring Kafka after
successful completion of the business transaction.

Spring's `@TransactionalEventListener` with the
`AFTER_COMMIT` phase prevents the listener from publishing
events for rolled-back appointment transactions.

The producer implementation includes:

- Appointment ID as the Kafka message key.
- Producer idempotence.
- `acks=all` acknowledgement configuration.
- JSON serialization.
- Asynchronous publication callbacks.
- Success and failure logging.

Appointment-keyed partitioning helps maintain ordering
for events associated with the same appointment under
a stable partition configuration.

### Idempotent consumer and offset management

Kafka consumers may receive duplicate events due to retries,
application restarts, offset commit failures or message replay.

Each appointment event contains a unique event identifier.

The consumer persists activity records using a PostgreSQL
unique constraint and atomic conflict handling through
`INSERT ... ON CONFLICT DO NOTHING`.

This prevents duplicate activity records for the same event ID.

Consumer processing also includes:

- Dedicated consumer group.
- Disabled automatic offset commits.
- Record-level acknowledgement.
- Transactional event persistence.
- Duplicate-event detection.
- Error-handling deserialization.

### Retry and dead-letter handling

Consumer failures are handled using Spring Kafka's
`DefaultErrorHandler` and `DeadLetterPublishingRecoverer`.

Failed records are retried with a bounded retry configuration.
Records that continue to fail are routed to a dedicated
dead-letter topic for investigation.

The implementation was tested using successful events,
duplicate events, deliberately failing events and
malformed JSON messages.

### Kafka infrastructure and fault-tolerance experiments

Before integrating Kafka into MedCore, I configured a
three-broker KRaft cluster using Docker.

The local environment was used to investigate:

- Topic partitions and replication.
- Consumer groups and partition assignment.
- Consumer rebalancing.
- Offset management and message replay.
- Leader election and broker failures.
- In-sync replicas and producer acknowledgements.

The application was also integrated with managed Kafka using
SASL_SSL authentication and environment-based credentials.

Cloud-connected event publication, consumption and PostgreSQL
activity persistence were verified end to end from the
locally running backend.

### Delivery guarantees

The Kafka implementation supports at-least-once-style
consumption with database-enforced consumer idempotency.

However, after-commit publishing is not a complete
transactional Kafka outbox. A failure between database
commit and successful Kafka publication can still result
in a missing event.

The transactional email outbox and Kafka event publication
are separate implementations with different reliability
properties.

---

## Production Database Migration with Flyway

MedCore's existing production PostgreSQL database had evolved
through historical schema changes and Hibernate updates.

Introducing controlled Flyway migrations required reconciling
the existing schema without unnecessarily recreating tables
or losing application data.

The migration process involved:

- Auditing existing tables, columns, indexes and constraints.
- Creating a production backup using `pg_dump`.
- Restoring the backup into an isolated PostgreSQL environment.
- Testing migrations against the restored database.
- Checking existing data for uniqueness and scheduling conflicts.
- Controlled Flyway baselining and schema reconciliation.
- Hibernate schema validation.

The production database was successfully migrated to
Flyway schema version 32.

The reconciliation migration introduced:

- 23 performance-oriented indexes.
- 7 partial unique indexes.
- A PostgreSQL GiST exclusion constraint to prevent
  overlapping active doctor schedules.

The production configuration uses Hibernate
`ddl-auto: validate`, Flyway migration validation and
disabled Flyway clean operations.

This allows database constraints and schema changes to be
managed explicitly instead of relying on uncontrolled
automatic schema updates.

---

## System Design and Scalability

MedCore was also used as a practical environment for
understanding scalability, infrastructure behavior and
failure recovery.

The following experiments were integrated with the actual
Spring Boot application and tested using local Docker environments.

### Horizontal scaling and load balancing

Multiple backend instances were configured behind an
Nginx reverse proxy using the `least_conn` load-balancing strategy.

Three backend instances shared PostgreSQL and Redis infrastructure.

This environment was used to investigate request distribution,
shared application state, database connection usage and
horizontal scaling.

### PostgreSQL read replicas

Implemented asynchronous PostgreSQL primary-replica
streaming replication in a local Docker environment.

Integrated read-write routing into the Spring Boot backend
using separate HikariCP connection pools and routing data sources.

The routing strategy directs writes and consistency-sensitive
reads to the primary, while selected read operations can
use the replica.

The implementation includes:

- Replica connectivity monitoring.
- WAL replication lag monitoring.
- Health-based read routing.
- Primary fallback for eligible reads.
- Replica recovery verification.

Replication lag, stale reads and replica unavailability
were deliberately tested to understand eventual consistency
and failure handling.

This implementation focuses on read scaling and replica
availability, rather than automatic primary failover.

### Performance and load testing

Used k6 to evaluate the application under concurrent HTTP
requests against three backend instances behind Nginx.

Observed results from a controlled local test:

- Virtual users: 50
- Test duration: 60 seconds
- Total HTTP requests: 2,738
- Average throughput: approximately 45 requests/second
- Average response time: approximately 102 ms
- p95 response time: approximately 495 ms
- HTTP request failure rate: 0%

These results describe a specific local test configuration.
They do not represent production traffic or guaranteed
application capacity.

---

## MedNexa AI — Hospital Knowledge Assistant

MedNexa AI is an integrated component of MedCore HMS,
designed to provide contextual answers about hospital-specific
policies, services, procedures and uploaded knowledge documents.

It uses **Retrieval-Augmented Generation (RAG)** rather than
depending entirely on a general-purpose language model.

The service is built using Spring AI, Google Gemini,
PostgreSQL, pgvector and Redis.

### Document ingestion and semantic retrieval

Hospital administrators can upload text-based PDF documents
through an authenticated document management interface.

The ingestion pipeline performs:

1. PDF validation and text extraction.
2. Token-based overlapping document chunking.
3. Vector embedding generation using Gemini.
4. Hospital and document metadata assignment.
5. Vector persistence in PostgreSQL using pgvector.

When a hospital user asks a question, the application
generates a query embedding, retrieves relevant
hospital-specific document chunks and passes the retrieved
context to the language model.

The implementation uses 3,072-dimensional embeddings,
cosine similarity, configurable similarity thresholds
and Top-K retrieval.

Hospital-specific metadata filtering ensures that retrieval
is restricted to the authenticated user's tenant.

### Conversational RAG

MedNexa supports contextual conversations through persistent
JDBC-backed chat memory and query rewriting.

Follow-up questions are rewritten using recent conversation
context before semantic retrieval.

This helps the retrieval pipeline understand questions
that depend on previous interactions.

Conversation memory is isolated using hospital, user
and conversation identifiers.

The RAG pipeline also supports:

- Grounded and general response classification.
- Document-level source attribution.
- Context-aware follow-up questions.
- Prompt-based hallucination mitigation.
- Instructions for treating retrieved documents as untrusted data.

These controls improve contextual relevance and transparency
but do not guarantee factual accuracy or complete protection
against prompt injection.

MedNexa is a hospital knowledge assistant, not a medical
diagnosis or treatment recommendation system.

### AI security and resource protection

AI requests and document management operations are protected
using Spring Security, JWT authentication, role-based
authorization and tenant validation.

Because external AI providers have request and token limits,
MedNexa includes several resource protection mechanisms:

- Atomic Redis Lua rate limiting.
- Global and per-user request limits.
- Approximate input token budgeting.
- Bounded conversation history.
- Maximum response token limits.
- PDF size, page and chunk restrictions.
- Bounded provider retries with exponential backoff.
- Centralized exception handling.

Document ingestion, semantic retrieval, document management
and conversation memory all incorporate tenant-specific
access controls.

### Independent service extraction

Initially, the AI functionality was integrated directly
into the main MedCore backend.

Adding AI dependencies, PDF processing, vector database
connections and conversation memory increased the core
application's resource requirements and introduced memory
pressure during constrained deployments.

To address this, I extracted MedNexa into an independently
deployable Spring Boot service.

The extracted service uses lightweight JDBC-based
authentication instead of duplicating the entire core
application's JPA entity structure.

The separation preserves existing JWT authentication,
REST API contracts, vector data and conversation memory.

Additional resource optimization involved:

- JVM heap and garbage collector configuration.
- HikariCP connection pool tuning.
- Tomcat thread pool configuration.
- Independent multi-stage Docker builds.
- Environment-specific application settings.
- Spring Boot Actuator health monitoring.

During local Docker observations, the core backend's
memory usage decreased from approximately 985 MiB to
792.7 MiB after AI service extraction, an observed
reduction of approximately 19.5%.

This measures the core backend's memory usage, not the
combined memory consumption of both services.

MedCore and MedNexa were deployed as separate Render
services while retaining a unified Next.js frontend.

---

## Tech Stack

**Programming Languages**

Java 21, SQL, JavaScript

**Backend**

Spring Boot, Spring Security, Spring Data JPA, Hibernate,
Spring JDBC, REST APIs, JWT, Maven, Spring Mail

**Database and Caching**

PostgreSQL, Redis, pgvector, Flyway, HikariCP

**Messaging**

Apache Kafka, Spring Kafka

**Artificial Intelligence**

Spring AI, Google Gemini, Retrieval-Augmented Generation,
Vector Embeddings, Semantic Search, Persistent Chat Memory

**Frontend**

Next.js (App Router), React, Tailwind CSS, shadcn/ui,
Zustand, React Hook Form, Zod

**DevOps and Infrastructure**

Docker, Docker Compose, Nginx, GitHub Actions CI,
Git, GitHub, Spring Boot Actuator

**Testing**

JUnit 5, Mockito, Spring Boot Integration Testing,
Postman, k6, Swagger/OpenAPI

**External Services**

Cloudinary, Email Provider, Google Gemini API

**Hosting**

- Vercel — Next.js frontend
- Render — MedCore backend and MedNexa AI service
- Railway — PostgreSQL and pgvector
- Ntail — Managed Apache Kafka

---

## Testing

Backend testing uses JUnit 5, Mockito and a separate
PostgreSQL test database.

Transaction and concurrency testing are particularly
important because MedCore contains interconnected business
operations that require consistent database state.

| Test | What it checks |
|---|---|
| `SuperAdminTransactionIntegrationTest` | Transaction rollback behavior |
| `SuperAdminTransactionRollbackTest` | User rollback when outbox persistence fails |
| `SuperAdminTransactionSuccessTest` | Successful persistence of both user and outbox records |
| `SuperAdminConcurrentRequestTest` | Duplicate email protection under concurrent requests |

Additional verification includes:

- Kafka duplicate-event processing.
- Kafka retry and dead-letter recovery.
- Malformed Kafka message handling.
- Database backup restoration.
- Flyway migration and Hibernate schema validation.
- PostgreSQL replica failure and recovery.
- Redis rate-limiting behavior.
- AI token management and RAG service unit testing.
- Hospital-specific semantic retrieval.
- Cross-tenant document access checks.
- Persistent conversation and follow-up question testing.
- Application build and deployment verification.

Run backend tests:

```bash
cd backend
./mvnw test
```

---

## Run Locally

### Requirements

- Java 21
- Maven
- Node.js 20+
- PostgreSQL
- Redis
- Apache Kafka
- Docker and Docker Compose for containerized infrastructure
- PostgreSQL with pgvector for MedNexa AI
- Gemini API key for AI functionality

### Backend

```bash
cd backend

cp .env.example .env

# Configure the required database, Redis, Kafka,
# JWT, email and Cloudinary environment variables.

./mvnw spring-boot:run
```

Ensure the required environment variables are available
to the application and the appropriate Spring profile
is selected.

Flyway executes database migrations when enabled in the
active profile.

For an existing database, review the migration and
baseline configuration before applying schema changes.

### MedNexa AI Service

```bash
cd mednexa-service

# Configure database, vector database, Redis,
# JWT and Gemini API environment variables.

mvn spring-boot:run
```

MedNexa uses port `8081` in its local configuration.

Ensure that PostgreSQL, pgvector and Redis are available
before running the AI service.

### Frontend

```bash
cd frontend

cp .env.example .env.local

npm install
npm run dev
```

Configure the frontend environment variables for the
core backend and MedNexa service.

The independent AI service URL is configured through:

```env
NEXT_PUBLIC_MEDNEXA_API_URL=http://localhost:8081
```

Open `http://localhost:3000`.

---

## Software Engineering and Development Workflow

Throughout the development of MedCore, I followed an
incremental implementation and verification process.

Major features and architectural changes were developed
using dedicated Git branches and integrated through pull requests.

The development workflow includes:

- Feature-based development.
- Git feature branching and pull requests.
- Meaningful commit messages.
- GitHub Actions CI build verification.
- Environment-specific configurations.
- Database migration management.
- Unit and integration testing.
- Application log analysis and debugging.
- Independent container builds and cloud deployments.
- Technical documentation of implementation decisions.

Sensitive configuration values, including database
credentials, API keys and JWT secrets, are managed
through environment variables.

---

## What I am learning now

MedCore is an evolving software engineering project
that I use to apply backend and system design concepts
in a practical application.

The project has progressed from core hospital management
functionality to transactional reliability, Redis caching,
event-driven processing, database optimization,
scalability experiments and AI service integration.

Further areas of improvement include:

- Advanced distributed locking strategies.
- Comprehensive application observability and tracing.
- Transactional outbox-based Kafka publication.
- Automated dead-letter event recovery.
- More extensive performance and failure testing.
- Improved automated deployment pipelines.
- Systematic RAG retrieval and response evaluation.

I maintain technical notes in the
[backend/docs](https://github.com/dulal-jgec/medcore-hms/tree/main/backend/docs)
directory to document implementation decisions,
engineering challenges and lessons learned.

---

## More docs

Module-wise design notes are available in
[backend/docs](https://github.com/dulal-jgec/medcore-hms/tree/main/backend/docs).

The documentation covers database design, authentication,
hospital management, doctor management, patients,
appointments, medical records, prescriptions, pharmacy,
billing, nurse workflows, laboratory workflows,
receptionist, accountant and Super Admin modules.

The repository also contains technical documentation
covering backend reliability, database engineering,
system design and AI integration.

---

## Author

**SK Dulal Islam**

Java Backend / Full-Stack Developer  
B.Tech in Information Technology  
Jalpaiguri Government Engineering College (2023–2027)

- GitHub: [dulal-jgec](https://github.com/dulal-jgec)
- LinkedIn: [SK Dulal Islam](https://www.linkedin.com/in/sk-dulal-islam-4b02542b2)

MedCore was originally developed during my internship
and continues to evolve as an independent software
engineering project.
