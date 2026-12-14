# PostgreSQL Database Replication — MedCore HMS

## Overview

A local Docker-based experiment integrating PostgreSQL physical streaming replication into MedCore's Spring Boot backend. The goal is to learn read scaling, eventual consistency and resilience to read-replica outages, not to claim production high availability.

## Architecture

```mermaid
flowchart TD
    A[MedCore API] --> C{Redis cache hit?}
    C -->|Yes| R[Cached response]
    C -->|No| D[Lazy connection / RoutingDataSource]
    D -->|Writes and critical reads| P[Primary PostgreSQL :5433]
    D -->|Eligible doctor listing reads| H{Replica healthy and lag acceptable?}
    H -->|Yes| S[Replica PostgreSQL :5434]
    H -->|No| P
    S -. Connection acquisition failure .-> P
    P -->|Asynchronous WAL streaming| S
    M[ReplicaHealthMonitor] -. Checks connectivity .-> S
    M -. Checks WAL lag .-> P
```

Authentication and other database operations remain on Primary. Only the allowlisted read-only `DoctorServiceImpl.getAllDoctors` transaction is routed to Replica. Cache hits can bypass database routing for the listing itself.

## Local environment

- PostgreSQL 16, Docker containers `postgres-primary` and `postgres-replica`.
- Primary port 5433; Replica port 5434; database `medcore_replication`.
- Spring Boot 3.5.5, Java 21, Spring Data JPA, HikariCP, PostgreSQL JDBC.
- Profiles `dev,replication`; backend port 8081; Redis lab port 6380, logical database 1.
- Physical standby initialized using `pg_basebackup -R` and a replication role; WAL streaming configured through PostgreSQL authentication rules.
- Local schema generated with Hibernate update and Flyway disabled. This is not the production migration strategy.

## Application implementation

| Component | Responsibility |
|---|---|
| `DataSourceConfig` | Separate Primary and Replica Hikari pools; routing DataSource wrapped in `LazyConnectionDataSourceProxy` |
| `DataSourceType` | PRIMARY and REPLICA routing keys |
| `RoutingDataSource` | Transaction-aware selection, health-aware routing and connection acquisition fallback |
| `ReplicaHealthMonitor` | Scheduled connectivity and WAL lag checks; volatile eligibility flag |
| `application-replication.yml` | Local database, Redis and Replica pool configuration |

Replica pool settings: maximum 5 connections, minimum idle 1, connection timeout 2000 ms, validation timeout 1000 ms, initialization fail timeout -1, read-only true. These are experimental settings, not production sizing recommendations.

The monitor uses a 5000 ms fixed delay, checks connection validity and queries Primary's `pg_stat_replication`. The intended normal WAL lag threshold is 1 MiB; zero was used for the final local test. Confirm the normal threshold has been restored before committing.

## Verification and experiments

### 1. Streaming replication

```powershell
docker exec postgres-primary psql -U admin -d medcore_replication -c "SELECT application_name, state, sync_state, pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) AS lag_bytes FROM pg_stat_replication;"
```

Observed: `walreceiver | streaming | async | 0` at the time of measurement.

### 2. Actual read and write integration

Doctor creation succeeded through the API. Both databases returned doctor ID 1, hospital ID 1, General Medicine, ACTIVE. Replica-side statement logs previously showed `BEGIN READ ONLY`, the doctor listing SQL and `COMMIT`, confirming actual read execution on Replica.

### 3. Replication lag and eventual consistency

```powershell
docker exec postgres-replica psql -U admin -d medcore_replication -c "SELECT pg_wal_replay_pause();"
```

A second doctor was created through the API. Primary contained two doctors while Replica contained one. A listing request with a fresh cache key returned `totalElements: 1`.

```powershell
docker exec postgres-replica psql -U admin -d medcore_replication -c "SELECT pg_wal_replay_resume();"
```

After resuming replay, the user observed `totalElements: 2`. Cache behavior must be considered separately; this does not establish automatic invalidation of all stale cache entries.

### 4. Replica outage and recovery

```powershell
docker stop postgres-replica
# Call doctor listing using a previously unused page size.
docker start postgres-replica
```

Before fallback was implemented, Replica outage caused connection timeout and API failure. After implementation, logs showed `Database routing: REPLICA` followed by `Replica connection failed. Falling back to PRIMARY`. The observed interval before fallback was approximately 2.013 seconds, not total API latency.

### 5. Health-aware routing

During an outage, logs showed `Replica health changed: DOWN` and, on a subsequent HTTP request, `Replica unhealthy. Routing directly to PRIMARY`. Background email-outbox operations continued using Primary. After restarting Replica, the user observed `Database routing: REPLICA` without restarting the application.

### 6. Lag-aware routing

The monitor was extended to reject excessive WAL byte lag even when Replica connectivity is healthy. The final test was reported complete by the developer; detailed final logs and timing were not supplied. No strict consistency guarantee is claimed.

## Limitations and future work

- One read replica on the same host; no independent infrastructure failure domains.
- No automatic Primary promotion, fencing or failover orchestration.
- Connection acquisition fallback does not retry a query that fails mid-execution.
- Periodic health checks can be stale; WAL byte lag does not guarantee time-bounded staleness or read-after-write consistency.
- Redis may retain stale listing results after replication catches up.
- Transaction-name allowlist is intentionally narrow and could later be replaced by explicit routing annotations.
- Multiple replicas would require individual health/lag tracking and read load balancing.
- Production migration, security, monitoring and deployment validation remain separate tasks.

## Cleanup and reproducibility

Resume WAL replay after experiments, start both database containers, restore the normal lag threshold, and verify streaming. If statement logging was temporarily enabled on Replica, restore its previous configuration. Never commit `.env`, passwords, access tokens, personal test records or local database volumes.
