# ThreatScope

## Relational Database Design and Implementation of an IP Threat Intelligence Platform

**University:** HSE University  
**Course:** DSBA Databases 26/27  
**Student:** [Full Name]  
**Academic Group:** [Group Number]  
**Project Repository:** [ThreatScope](https://github.com/jokymoki/ThreatScope)  
**Source Revision:** c2889fb33667f907fcfd1f7aeb6563f3fd68f917  
**Submission Date:** [Submission Date]

---

# Introduction

ThreatScope is an educational database-driven application developed to collect, store, manage, and analyze IP address intelligence obtained from external cybersecurity information providers.

The project demonstrates the practical application of relational database design, normalization, integrity constraints, analytical SQL queries, transaction management, and concurrency control within a functional software system.

The primary focus of this report is the relational database architecture and the engineering decisions underlying its implementation. Particular attention is given to the transformation of domain requirements into a relational schema, the identification of functional dependencies, the elimination of data anomalies, and the organization of database operations.

The report also examines the limitations of the implemented solution and considers alternative architectural approaches. These alternatives are evaluated in the context of the project's educational scope and potential future development.

All implementation descriptions refer to the specified source revision of ThreatScope. Reconstructed preliminary models and hypothetical examples are explicitly identified where applicable. The source-based analysis does not represent an independent runtime verification of every described operation.

---

# 1. Explanatory Note

## 1.1. Domain Description

### Project Overview

Threat Intelligence is the collection, organization, and analysis of information concerning potential cybersecurity threats. One important component of Threat Intelligence is the investigation of IP addresses associated with suspicious network activity, malicious scanning, unauthorized access attempts, and other potentially harmful behavior.

External intelligence providers collect and distribute information about suspicious IP addresses. However, retrieving information from these providers alone does not necessarily provide a structured environment for long-term historical analysis.

ThreatScope addresses this problem by providing a centralized relational database for collecting, preserving, and analyzing IP address intelligence.

The main objective of the platform is not simply to display information obtained from external providers, but to accumulate data that can subsequently be used for independent historical and statistical analysis.

For example, an IP address may receive a high reputation risk score at one point in time and a considerably lower score during a later assessment. Preserving both observations allows users to investigate changes that would otherwise be lost if only the latest result were stored.

The system currently integrates with two external intelligence providers:

- **DShield**, which supplies IP addresses associated with reported suspicious network activity.
- **AbuseIPDB**, which provides IP reputation assessments and abuse report counts.

An address appearing in an external intelligence feed should be treated as an indicator requiring investigation rather than definitive evidence of malicious activity.

### Target Users

ThreatScope is intended primarily for the following categories of potential users:

- **Cybersecurity analysts**, investigating suspicious IP addresses and their historical reputation.
- **System administrators**, obtaining additional information about potentially suspicious network activity.
- **Security researchers**, analyzing historical reputation assessments and aggregate patterns.
- **Students**, studying practical applications of relational databases and Threat Intelligence.

The current implementation is a locally deployed educational prototype rather than a production-scale cybersecurity platform.

### Key User Scenarios

1. **IP Address Collection:** retrieving IP addresses from DShield and adding previously unknown addresses to the database.

2. **Reputation Enrichment:** obtaining reputation scores and abuse report counts for stored IP addresses through AbuseIPDB.

3. **Historical Analysis:** examining previous reputation assessments and identifying changes over time.

4. **IP Investigation:** searching for specific addresses and filtering records according to their latest available reputation category.

5. **Statistical Analysis:** examining risk distributions, report counts, check activity, and import activity.

6. **Import Monitoring:** reviewing the execution status, timestamps, and results of data collection operations.

7. **Database Management:** resetting collected data while preserving predefined reference entities.

8. **Integration Management:** configuring or removing the AbuseIPDB API key required for reputation enrichment.

The relational database represents the central component of ThreatScope and provides the foundation for historical data preservation, integrity enforcement, and analytical processing.

### Project Scope

The application does not directly monitor network traffic, block malicious addresses, or implement automated incident-response mechanisms.

The current system focuses on the collection, preservation, and analysis of externally supplied intelligence information.

Spamhaus is included in the source dictionary as a potential integration but is not implemented as an operational data provider.

Threat classification entities are included in the relational schema to support future classification functionality, although the current ingestion workflow does not populate threat classification associations.

## 1.2. Functional Requirements

The functional requirements define the operations that ThreatScope must support within its implemented scope.

| ID | Functional Requirement | Implementation |
|---|---|---|
| FR01 | Collect IP addresses from external Threat Intelligence sources. | DShield integration |
| FR02 | Validate collected IP addresses and prevent duplicate entries in the primary address registry. | Python IP validation and PostgreSQL unique constraint |
| FR03 | Preserve previously collected addresses instead of replacing the database contents with each new external dataset. | Accumulation of unique IP records |
| FR04 | Retrieve reputation scores and abuse report counts for stored IP addresses. | AbuseIPDB integration |
| FR05 | Preserve individual reputation assessments together with their corresponding sources and timestamps. | `history` relation |
| FR06 | Determine the currently displayed reputation category using the latest available assessment. | Latest-per-IP SQL queries |
| FR07 | Support exact IP address lookup and access to historical reputation records. | IP Intelligence API |
| FR08 | Support pagination and filtering of stored addresses by reputation category. | Parameterized SQL queries |
| FR09 | Record the execution of data collection and enrichment operations, including their status, timestamps, and result counts. | `import_run` relation |
| FR10 | Provide aggregate statistics describing the contents of the database. | Dashboard statistics |
| FR11 | Support analytical queries for reputation distribution, score histograms, check activity, import activity, and the most reported addresses. | Analytics API |
| FR12 | Allow the operator to reset collected data while preserving source and threat-type definitions. | Transactional database reset |
| FR13 | Allow the operator to configure, verify, and remove the external reputation provider API key. | AbuseIPDB settings API |
| FR14 | Prevent conflicting API mutation operations from executing simultaneously. | PostgreSQL session-level advisory lock |

### Functional Behavior

DShield collection retrieves up to 100 valid, distinct IP addresses per request.

Reputation enrichment processes batches of between 1 and 50 stored IP addresses. Previously unchecked addresses receive priority, followed by addresses with the oldest available reputation assessments.

The current displayed reputation category is determined using the latest available assessment according to the following classification:

| Category | Risk Score |
|---|---|
| Low | 0–24 |
| Medium | 25–74 |
| High | 75–100 |
| Unchecked | No historical assessment |
| Unknown | Historical assessment exists, but its risk value is NULL |

The latest available assessment represents the most recently stored reputation information rather than a guarantee of the address's actual current behavior.

### Data Modification Operations

ThreatScope supports the four principal categories of data operations:

| Operation | Application Scenario |
|---|---|
| Create | Insertion of IP addresses, reputation assessments, source definitions, and import records |
| Read | Retrieval of IP information, reputation history, import records, and analytical statistics |
| Update | Modification of import execution status, completion timestamps, and processed-record counts |
| Delete | Bulk removal of collected data through a controlled database reset operation |

Historical reputation assessments are appended rather than overwritten during normal application operation. This design supports the analytical purpose of ThreatScope by retaining earlier observations.

The database reset operation is implemented using PostgreSQL `TRUNCATE`, rather than individual row deletion through a `DELETE` statement.

### Functional Scope Limitations

The current implementation does not record every repeated appearance of an IP address in the DShield feed. Consequently, it supports historical reputation analysis but does not support complete feed-observation frequency analysis.

The schema supports the association of historical assessments with multiple threat categories, although the current ingestion workflow does not populate these associations.

The analytics subsystem distinguishes unknown reputation values from unchecked addresses, but the IP list API does not provide a separate unknown-category filter.

The application supports the storage of source-specific historical assessments. However, AbuseIPDB is currently the only implemented provider that writes reputation assessments to the history relation.

These limitations define the scope of the implemented educational prototype and provide opportunities for future development.

## 1.3. Non-Functional Requirements

### NFR01 — Data Integrity

The system shall maintain the consistency and validity of stored data through relational database integrity mechanisms.

The implementation uses:

- Primary key constraints.
- Foreign key constraints.
- Unique constraints.
- NOT NULL constraints.
- CHECK constraints for reputation scores, import counts, and operation statuses.

These mechanisms reduce the possibility of duplicate records, invalid references, and inconsistent data.

Not every semantic constraint of the domain is enforced directly by PostgreSQL. The distinction between database-level constraints and application-level assumptions is discussed in Section 1.5.

### NFR02 — Transactional Consistency

Operations involving multiple related database modifications shall be organized into transactions.

Data collection and reputation enrichment use atomic batch persistence. Successfully collected records and the corresponding successful operation status are committed together.

If a handled error occurs, the batch modifications are rolled back, while the failed operation is recorded separately.

This approach ensures that a successfully completed batch is not represented by a partially persisted set of records.

### NFR03 — Concurrency Control

Potentially conflicting database mutation operations shall be coordinated to prevent unintended interference.

ThreatScope implements PostgreSQL session-level advisory locks to coordinate the following API operations:

- DShield collection.
- AbuseIPDB enrichment.
- Database reset.

The session-level mechanism preserves the lock across intermediate transaction commits.

This requirement applies to application operations that follow the advisory locking protocol.

The command-line entry point and arbitrary external SQL clients are not automatically protected by this convention.

### NFR04 — Performance and Resource Management

The application shall limit the amount of data processed or returned by individual API requests.

The implementation provides:

- Pagination of stored IP addresses.
- Bounded reputation enrichment batches.
- Limited analytical time windows.
- Limited top-reported address results.
- SQL-side filtering and aggregation.

The maximum IP list page size is 100 records. Reputation enrichment is limited to 50 addresses per request. Analytical activity windows are limited to 90 days, and the top-reported query returns no more than 50 addresses.

Analytical calculations are performed primarily within PostgreSQL rather than transferring complete datasets to the frontend.

These restrictions limit response sizes and external work per request but do not restrict the total growth of historical data.

No formal performance benchmarks have been conducted. Additional indexing may become necessary as the historical dataset grows.

### NFR05 — Maintainability

The system shall use a modular architecture that separates different application responsibilities.

The implementation distinguishes:

- Database connection management.
- SQL operations.
- External intelligence integrations.
- Business logic and transaction management.
- API endpoints.
- User interface.

This separation reduces coupling between components and simplifies future maintenance and extension.

The principal technologies used are:

| Component | Technology |
|---|---|
| Database | PostgreSQL 17 |
| Backend | Python 3.12 |
| API Framework | FastAPI |
| Database Driver | Psycopg |
| External HTTP Requests | Requests |
| Frontend | HTML, CSS, JavaScript |
| Visualization | Chart.js |
| Deployment | Docker and Docker Compose |

### NFR06 — Deployment and Persistence

The system shall support local deployment with minimal manual configuration.

Docker and Docker Compose provide a containerized application environment consisting of a Python application service and a PostgreSQL database service.

A persistent database volume preserves stored information between ordinary container restarts. Database initialization and service health checks simplify the initial deployment process.

The application uses a single Uvicorn worker, consistent with the process-local API key storage mechanism.

The current dependency file does not pin all package versions, and no database migration framework is implemented. Consequently, the deployment is convenient for the educational environment but does not provide complete production-level reproducibility or schema evolution management.

### NFR07 — Credential Handling

The external AbuseIPDB API key shall not be intentionally persisted in the relational database.

The key is maintained in server process memory and can be configured or removed through the application settings.

The application is exposed through a local loopback address, while the PostgreSQL service is not directly published to the host network.

The API key is lost when the application process restarts. Separate worker processes would not automatically share the key.

These measures are appropriate for the intended local educational environment but do not constitute a complete production authentication, authorization, or secret-management system.

### NFR08 — Operation Traceability

The system shall maintain information about completed and ongoing data collection operations.

The import registry records:

- Data source.
- Execution start time.
- Execution completion time.
- Operation status.
- Number of successfully persisted records.

This information supports operational monitoring and investigation of handled failures.

The registry is not intended to function as an immutable security audit log, since its contents can be removed through the database reset operation.

An unexpected process termination may leave a previously committed operation in the `running` state.

### NFR09 — External Service Reliability

External intelligence providers may become temporarily unavailable or return invalid responses.

ThreatScope uses HTTP request timeouts of 15 seconds for DShield and 10 seconds for AbuseIPDB.

Handled external service errors are integrated into the transaction and operation-status management mechanisms.

The current implementation uses sequential synchronous requests and does not implement automated retries, rate-limit-aware scheduling, or a background job queue.

These limitations are acceptable within the project's educational scope.

## 1.4. Preliminary Database Schema

### Initial Conceptual Model

The initial conceptual model identifies IP addresses, intelligence providers, historical assessments, and threat categories as the principal entities of the domain.

An earlier project diagram stored in the repository contains the following entities:

- IP.
- SOURCE.
- THREAT_TYPE.
- HISTORY.

The earlier diagram represents an intermediate design artifact rather than the final implemented schema. It contains a direct threat identifier within the history entity and does not include the final import registry or the separate history-to-threat association.

As the model developed, additional requirements became relevant:

- Preserving multiple reputation assessments for one IP address.
- Identifying the source of each assessment.
- Recording data collection and enrichment operations.
- Supporting multiple threat categories for one historical assessment.
- Preserving reference entities independently of collected observations.

### Reconstructed Preliminary Relation

To demonstrate the normalization process, the following preliminary relation is reconstructed retrospectively.

It is an illustrative under-normalized model rather than an earlier executable version of the final database.

```sql
CREATE TABLE preliminary_observation_tag (
    history_id INTEGER,
    ip_id INTEGER,
    ip_address INET,
    observation_source_id INTEGER,
    observation_source_name VARCHAR(100),
    import_id INTEGER,
    import_source_id INTEGER,
    import_source_name VARCHAR(100),
    started_at TIMESTAMPTZ,
    finished_at TIMESTAMPTZ,
    records_imported INTEGER,
    status VARCHAR(100),
    risk INTEGER,
    reports INTEGER,
    checked_at TIMESTAMPTZ,
    threat_id INTEGER,
    threat_name VARCHAR(100),
    threat_description TEXT,
    PRIMARY KEY (history_id, threat_id)
);
```

Each row represents an association between a historical assessment and a threat category.

This preliminary structure contains repeated IP information, source information, import metadata, historical assessment values, and threat definitions.

It also cannot independently represent an address without historical assessments or an assessment without a threat category.

These problems motivate the separation of independently existing entities and their relationships.

### Final Database Entities

The final database contains six relations.

| Relation | Purpose |
|---|---|
| `ip` | Registry of unique IP addresses |
| `source` | Dictionary of external intelligence providers |
| `threat_type` | Dictionary of threat classifications |
| `import_run` | Registry of collection and enrichment operations |
| `history` | Historical reputation assessments |
| `history_threat` | Association between historical assessments and threat classifications |

### Entity-Relationship Diagram

```mermaid
erDiagram
    IP ||--o{ HISTORY : has
    SOURCE ||--o{ HISTORY : provides
    SOURCE |o--o{ IMPORT_RUN : identifies
    IMPORT_RUN |o--o{ HISTORY : contains
    HISTORY ||--o{ HISTORY_THREAT : classified_as
    THREAT_TYPE ||--o{ HISTORY_THREAT : defines

    IP {
        int id PK
        inet ip UK
    }

    SOURCE {
        int id PK
        varchar source UK
    }

    THREAT_TYPE {
        int id PK
        varchar type UK
        text description
    }

    IMPORT_RUN {
        int id PK
        int source_id FK
        timestamptz started_at
        timestamptz finished_at
        int records_imported
        varchar status
    }

    HISTORY {
        int id PK
        int ip_id FK
        int source_id FK
        int import_id FK
        int risk
        int reports
        timestamptz checked_at
    }

    HISTORY_THREAT {
        int history_id PK, FK
        int threat_id PK, FK
    }
```

The diagram represents the final implemented relational schema.

The optional participation of `source` in `import_run` and `import_run` in `history` reflects the nullability of the corresponding foreign keys in the SQL DDL.

### Relationship Cardinalities

| Parent Entity | Child Entity | Child Participation | Parent Participation |
|---|---|---|---|
| `ip` | `history` | Exactly one IP per assessment | Zero or more assessments |
| `source` | `history` | Exactly one source per assessment | Zero or more assessments |
| `source` | `import_run` | Zero or one source per run | Zero or more runs |
| `import_run` | `history` | Zero or one run per assessment | Zero or more assessments |
| `history` | `history_threat` | Exactly one assessment per association | Zero or more associations |
| `threat_type` | `history_threat` | Exactly one threat type per association | Zero or more associations |

The `history_threat` relation implements a many-to-many relationship between historical assessments and threat classifications.

Although its foreign key declarations do not explicitly contain `NOT NULL`, both attributes are non-nullable because they form a composite primary key.

## 1.5. Textual Data Constraints

The following constraints describe the intended domain rules and their actual enforcement in the implemented database.

| ID | Data Constraint | Enforcement |
|---|---|---|
| DC01 | Every entity record must have a unique identifier. | Primary key constraints |
| DC02 | Every IP address must be unique. | `UNIQUE` and `NOT NULL` |
| DC03 | Every source name must be unique. | `UNIQUE` and `NOT NULL` |
| DC04 | Every threat-type name must be unique. | `UNIQUE` and `NOT NULL` |
| DC05 | Every historical assessment must reference an existing IP address. | Non-null foreign key |
| DC06 | Every historical assessment must reference an existing intelligence source. | Non-null foreign key |
| DC07 | A historical assessment may optionally reference an import operation. | Nullable foreign key |
| DC08 | An import operation should identify its corresponding intelligence source. | Application logic; nullable foreign key in the DDL |
| DC09 | A known reputation score must be between 0 and 100. | CHECK constraint |
| DC10 | A known report count should be nonnegative. | Intended domain constraint; not enforced by the DDL |
| DC11 | A known imported-record count must be nonnegative. | CHECK constraint |
| DC12 | An operation status must be running, success, or failed. | CHECK and NOT NULL constraints |
| DC13 | The completion time of an operation should not precede its start time. | Intended domain constraint; not enforced by the DDL |
| DC14 | The same historical assessment and threat-type association must not occur twice. | Composite primary key |
| DC15 | A historical assessment associated with an import should have the same source as that import. | Application logic; no explicit cross-table enforcement |
| DC16 | The recorded import count should correspond to the committed operation results. | Service and transaction logic |
| DC17 | Historical assessments should remain available during ordinary ingestion operations. | Append-oriented application logic |

### Database-Level and Application-Level Constraints

Primary keys, foreign keys, unique constraints, and CHECK constraints provide direct database-level integrity enforcement.

However, several semantic requirements are maintained by application logic rather than by explicit SQL constraints.

For example, the current database does not enforce that:

- The number of reports must be nonnegative.
- Every import must reference a source.
- The finish time must be greater than or equal to the start time.
- The source of a historical assessment must match the source of its associated import.
- Operation status transitions must follow a predefined lifecycle.

A PostgreSQL CHECK constraint does not reject NULL values unless the attribute is additionally declared `NOT NULL`.

Therefore, the risk and imported-record count constraints apply to non-null values.

The `INET` data type provides native validation and representation of IPv4 and IPv6 network addresses. However, PostgreSQL `INET` also permits network masks. The application restricts normal input to host addresses through Python validation, while the SQL schema does not explicitly enforce host-only masks.

Similarly, source names and threat-type names must be non-null and unique, but the database does not prohibit empty strings.

The foreign keys use PostgreSQL's default referential action, `NO ACTION`, because no alternative deletion or update behavior is explicitly specified.

These distinctions demonstrate that database-level integrity and complete domain-level correctness are related but not identical concepts.

## 1.6. Formalization of Constraints

### Notation

The following notation is used to describe functional dependencies:

- I — IP identifier.
- A — IP address.
- S — source identifier.
- N — source name.
- T — threat-type identifier.
- K — threat-type name.
- D — threat description.
- R — import-run identifier.
- H — historical assessment identifier.

A functional dependency X → Y means that the value of X uniquely determines the value of Y.

### Functional Dependencies

#### Relation `ip`

Attributes:

`ip(I, A)`

Functional dependencies:

- I → A
- A → I

The IP identifier is the primary key.

The IP address is an alternative candidate key because it is both unique and non-null.

Candidate keys:

- {I}
- {A}

#### Relation `source`

Attributes:

`source(S, N)`

Functional dependencies:

- S → N
- N → S

Candidate keys:

- {S}
- {N}

The source identifier is used as the primary key, while the source name is an alternative candidate key.

#### Relation `threat_type`

Attributes:

`threat_type(T, K, D)`

Functional dependencies:

- T → K, D
- K → T, D

Candidate keys:

- {T}
- {K}

A threat identifier determines its name and description. Since threat names are unique and non-null, a threat name also determines the corresponding identifier and description.

#### Relation `import_run`

Attributes:

`import_run(R, source_id, started_at, finished_at, records_imported, status)`

Functional dependency:

R → source_id, started_at, finished_at, records_imported, status

Candidate key:

- {R}

The import identifier determines all attributes describing the corresponding operation.

No additional candidate key is established by the current schema.

#### Relation `history`

Attributes:

`history(H, ip_id, source_id, import_id, risk, reports, checked_at)`

Functional dependency:

H → ip_id, source_id, import_id, risk, reports, checked_at

Candidate key established by the DDL:

- {H}

Neither the IP identifier nor the timestamp independently determines a historical assessment.

The schema does not guarantee the uniqueness of:

- (ip_id, checked_at)
- (ip_id, source_id, checked_at)
- (ip_id, source_id, risk, reports)

Multiple assessments may have identical risk scores, report counts, or timestamps.

These records may still represent distinct assessment events and therefore must not automatically be treated as duplicate observations.

#### Relation `history_threat`

Attributes:

`history_threat(H, T)`

Candidate key:

- {H, T}

No nontrivial functional dependency from H to T or from T to H is established.

One historical assessment may be associated with multiple threat types, and one threat type may be associated with multiple historical assessments.

The composite key uniquely identifies each association.

### Summary of Functional Dependencies

| Relation | Functional Dependencies | Candidate Keys |
|---|---|---|
| `ip` | I → A; A → I | I, A |
| `source` | S → N; N → S | S, N |
| `threat_type` | T → K,D; K → T,D | T, K |
| `import_run` | R → all remaining attributes | R |
| `history` | H → all remaining attributes | H |
| `history_threat` | No established nontrivial dependency between H and T | (H,T) |

The analysis uses conventional relational functional dependency notation. Nullable SQL attributes require qualification when applying classical relational normal-form definitions.

### Conditional Semantic Dependency

A historical assessment associated with an import operation should have the same source as that operation.

The intended cross-relation constraint is:

`history.source_id = import_run.source_id`

whenever:

`history.import_id = import_run.id`

If each linked import has an identified source and the source-agreement rule is respected, then the following dependency holds on the subset of historical assessments associated with imports:

import_id → source_id

However, this is not an unconditional functional dependency enforced by the current history relation.

The `import_id` attribute is nullable, and the two independent foreign keys do not guarantee source agreement.

This conditional dependency creates a potential redundancy that is discussed in Section 1.7.

### Inclusion Dependencies

Foreign keys can be represented as inclusion dependencies.

The implemented inclusion dependencies are:

- history[ip_id] ⊆ ip[id]
- history[source_id] ⊆ source[id]
- history[import_id] ⊆ import_run[id], for non-null import identifiers.
- import_run[source_id] ⊆ source[id], for non-null source identifiers.
- history_threat[history_id] ⊆ history[id]
- history_threat[threat_id] ⊆ threat_type[id]

These dependencies ensure referential integrity between independently stored entities.

Inclusion dependencies differ from functional dependencies because they describe relationships between sets of values in different relations rather than unique determination of attributes within one relation.

### Multivalued Dependencies

A multivalued dependency X ↠ Y describes the independence of a set of Y values from the remaining attributes of a relation for a fixed X value.

A historical assessment may have several associated threat classifications.

In the binary association relation:

`history_threat(H, T)`

the dependency:

H ↠ T

is trivial because H and T together constitute the complete set of attributes of the relation.

The corresponding reverse multivalued dependency is also trivial.

In the reconstructed preliminary relation, historical assessment attributes repeat for each associated threat category.

The decomposition can be justified through the functional dependencies:

- H → observation attributes
- T → threat definition attributes

There is no need to assume an additional independent multivalued fact that is not supported by the domain.

Consequently, the project does not claim that a nontrivial independent multivalued dependency required further decomposition into Fourth Normal Form.

### Other Formal Constraints

The reputation score satisfies:

0 ≤ risk ≤ 100

for known risk values.

The imported-record count satisfies:

records_imported ≥ 0

for known counts.

The intended report count constraint is:

reports ≥ 0

However, this constraint is not enforced by the implemented DDL.

The operation status belongs to the following set:

status ∈ {running, success, failed}

The intended temporal constraint is:

finished_at ≥ started_at

whenever the completion timestamp exists.

The agreement between an import's stored count and its actual persisted results represents an aggregate and application-level consistency rule rather than an ordinary functional dependency.

## 1.7. Normalization

The following normalization derivation retrospectively explains the final relational design using the reconstructed preliminary relation.

It does not imply that every presented transformation was performed as a separately documented chronological development step.

### First Normal Form — 1NF

First Normal Form requires attributes to contain individual values rather than repeating groups or lists of independently meaningful values.

A preliminary conceptual representation could store several threat classifications inside one historical assessment record.

For example:

| History ID | IP Address | Risk | Threat Types |
|---|---|---|---|
| 501 | 192.0.2.10 | 80 | Scanning, Brute force |

This representation combines several threat classifications within one attribute.

To obtain an atomic relational representation, each history-to-threat association can be represented by a separate row.

| History ID | Threat ID | IP Address | Risk | Threat Name |
|---|---|---|---|---|
| 501 | 10 | 192.0.2.10 | 80 | Scanning |
| 501 | 20 | 192.0.2.10 | 80 | Brute force |

The resulting preliminary observation-tag relation uses atomic attributes but introduces repetition.

The composite candidate key is:

(history_id, threat_id)

### Second Normal Form — 2NF

Second Normal Form requires every non-prime attribute to be fully functionally dependent on every candidate key.

In the preliminary relation, observation attributes depend only on `history_id`, while threat definition attributes depend only on `threat_id`.

Examples include:

- history_id → risk, reports, checked_at
- threat_id → threat_name, threat_description

These dependencies are partial dependencies on the composite key.

To eliminate them, the relation is decomposed into:

- A historical observation relation.
- A threat definition relation.
- A history-to-threat association relation.

The resulting structure corresponds conceptually to:

`history(history_id, observation_attributes)`

`threat_type(threat_id, threat_name, threat_description)`

`history_threat(history_id, threat_id)`

This decomposition removes the need to repeat an observation's reputation values for every associated threat category.

It also permits a historical assessment to exist without any associated threat category.

### Third Normal Form — 3NF

Third Normal Form requires that, for each nontrivial functional dependency X → Y, either X is a superkey or each dependent attribute outside X is prime.

After eliminating partial dependencies, the wider observation relation may still contain transitive dependencies.

For example:

history_id → ip_id → ip_address

history_id → source_id → source_name

history_id → import_id → import_metadata

Storing all these attributes in one historical observation relation would repeatedly store information about independently existing entities.

The following decomposition addresses these transitive dependencies:

- IP address information is separated into the `ip` relation.
- Intelligence provider information is separated into the `source` relation.
- Import operation metadata is separated into the `import_run` relation.
- Historical assessments retain references to these entities.
- Threat definitions are maintained independently in `threat_type`.
- Many-to-many relationships are represented through `history_threat`.

This decomposition allows source information, IP addresses, import operations, and threat definitions to exist independently of historical reputation records.

### Lossless Decomposition and Dependency Preservation

A relational decomposition is lossless when the original relation can be reconstructed from the decomposed relations without generating incorrect additional tuples.

For the fully populated illustrative preliminary relation, the decomposition shares determinants that are candidate keys of the extracted relations.

Examples include:

- `ip_id` between the IP registry and observation information.
- `source_id` between source definitions and related records.
- `import_id` between import metadata and historical assessments.
- `history_id` between historical observations and classification associations.
- `threat_id` between threat definitions and classification associations.

For a binary decomposition of a relation R into R1 and R2, the standard lossless-join condition is satisfied when the shared attributes functionally determine all attributes of at least one resulting relation.

Under the stated dependencies and the assumptions of the fully populated preliminary model, the individual decompositions satisfy this condition.

The principal key-based dependencies are preserved within the resulting relations.

However, the implemented SQL schema allows nullable foreign keys and entities without related observations. Therefore, reconstructing every possible implemented SQL state may require outer joins rather than ordinary inner joins.

### Boyce-Codd Normal Form — BCNF

Boyce-Codd Normal Form requires every determinant of a nontrivial functional dependency to be a superkey.

Under the functional dependencies established directly by primary key and unique constraints, the classical relational counterparts of the six implemented relations satisfy BCNF.

However, the historical assessment relation requires additional consideration because of the intended agreement between the source of an assessment and the source of its associated import.

For run-linked historical assessments, the intended semantic dependency is:

import_id → source_id

A single import operation may produce multiple historical assessments.

Consequently, `import_id` is not a superkey of the run-linked history subset, and `source_id` is not a prime attribute.

Under this semantic dependency, the run-linked history subset does not satisfy 3NF or BCNF.

### Remaining Conditional Redundancy

Consider the following example.

`import_run`:

| ID | Source ID |
|---|---|
| 15 | 2 |

`history`:

| History ID | Import ID | Source ID |
|---|---|---|
| 101 | 15 | 2 |
| 102 | 15 | 2 |
| 103 | 15 | 2 |

If the source identifier of import 15 is changed, the existing historical assessments are not automatically updated to reflect the new source.

The current independent foreign keys cannot guarantee the consistency of these two source references.

One alternative would be to remove the direct source identifier from the historical assessment relation and retrieve it exclusively through `import_run`.

However, this alternative would require reconsidering assessments that are not associated with an import operation.

Another possibility would be to separate standalone assessments from run-linked assessments.

A further alternative would be to retain both source identifiers while introducing a cross-relation integrity mechanism, such as a composite foreign key. This would enforce source agreement but would not remove the underlying redundancy.

The current project retains the direct source reference and optional import reference.

This provides structural flexibility but introduces an application-level consistency requirement.

### Summary of Normalization Results

| Relation | First Normal Form | Second Normal Form | Third Normal Form and BCNF |
|---|---|---|---|
| `ip` | Satisfied | Satisfied | Satisfied under the identified dependencies |
| `source` | Satisfied | Satisfied | Satisfied under the identified dependencies |
| `threat_type` | Satisfied | Satisfied | Satisfied under the identified dependencies |
| `import_run` | Satisfied | Satisfied | Satisfied under the identified dependencies |
| `history` | Satisfied | Satisfied | Conditional redundancy remains for run-linked assessments |
| `history_threat` | Satisfied | Satisfied | Satisfied under the identified dependencies |

The normalization process eliminates the principal insertion, update, and deletion anomalies associated with storing IP addresses, source definitions, historical observations, import metadata, and threat classifications in a single relation.

The final schema achieves a substantial degree of normalization.

Nevertheless, it should not be characterized as unconditionally satisfying BCNF under every intended domain dependency.

This qualification reflects the distinction between formally enforced database constraints and additional semantic requirements of the application.

## 1.8. Analysis of an Under-Normalized Schema

Consider the following hypothetical under-normalized relation:

`RawCheckTag(history_id, threat_id, ip_address, source_name, risk, threat_name, threat_description)`

The composite primary key consists of:

(history_id, threat_id)

An example dataset is presented below.

| History ID | Threat ID | IP Address | Source | Risk | Threat Name |
|---|---|---|---|---|---|
| 501 | 10 | 192.0.2.10 | ExampleProvider | 80 | Scanning |
| 501 | 20 | 192.0.2.10 | ExampleProvider | 80 | Brute force |

These records represent one historical assessment associated with two threat classifications.

The example is hypothetical and does not represent actual collected ThreatScope data.

### Update Anomaly

Suppose the risk score of historical assessment 501 must be corrected from 80 to 60.

In the under-normalized relation, the score must be modified in both records.

If only one record is updated, the relation contains two different reputation scores for the same assessment.

| History ID | Threat ID | Risk |
|---|---|---|
| 501 | 10 | 60 |
| 501 | 20 | 80 |

This violates the functional dependency:

history_id → risk

A similar anomaly occurs when modifying the description of a threat category associated with multiple historical assessments.

### Insertion Anomaly

Suppose a new historical assessment has no assigned threat category.

The under-normalized relation requires a threat identifier as part of its composite primary key.

Consequently, the assessment cannot be inserted without providing an associated threat category.

This incorrectly makes the existence of an assessment dependent on its classification.

### Deletion Anomaly

Suppose a historical assessment has only one associated threat category.

Deleting the association from the under-normalized relation also deletes the complete historical assessment.

The intended operation may have been only to remove the classification rather than the reputation information itself.

### Normalized Solution

The implemented relational structure separates observations, threat definitions, and their associations.

`history`:

| History ID | IP ID | Risk |
|---|---|---|
| 501 | 1 | 80 |

`threat_type`:

| Threat ID | Threat Name |
|---|---|
| 10 | Scanning |
| 20 | Brute force |

`history_threat`:

| History ID | Threat ID |
|---|---|
| 501 | 10 |
| 501 | 20 |

Under this structure:

- The reputation score is stored only once.
- Threat definitions are maintained independently.
- An assessment can exist without threat classifications.
- Removing a classification association does not remove the historical assessment.
- Modifying a threat definition does not require updating historical observations.

This decomposition eliminates the described update, insertion, and deletion anomalies.

The current application does not populate threat classification associations, but the implemented relational structure supports these relationships.

## 1.9. SQL DDL

The following SQL script represents the implemented database schema stored in `database/schema.sql`.

The script is reproduced without introducing hypothetical improvements or additional integrity constraints.

```sql
CREATE TABLE ip (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ip INET UNIQUE NOT NULL
);

CREATE TABLE source (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    source VARCHAR(100) UNIQUE NOT NULL
);

CREATE TABLE threat_type (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    type VARCHAR(100) UNIQUE NOT NULL,
    description TEXT
);

CREATE TABLE import_run (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    source_id INT REFERENCES source(id),
    started_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    finished_at TIMESTAMPTZ,
    records_imported INT CHECK (records_imported >= 0),
    status VARCHAR(100) NOT NULL CHECK (
        status IN ('running', 'success', 'failed')
    )
);

CREATE TABLE history (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ip_id INT REFERENCES ip(id) NOT NULL,
    source_id INT REFERENCES source(id) NOT NULL,
    import_id INT REFERENCES import_run(id),
    risk INT CHECK (risk BETWEEN 0 AND 100),
    reports INT,
    checked_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE history_threat (
    history_id INT REFERENCES history(id),
    threat_id INT REFERENCES threat_type(id),
    PRIMARY KEY (history_id, threat_id)
);
```

### Data Type Selection

| Data Type | Purpose |
|---|---|
| INT | Entity identifiers and numerical intelligence metrics |
| INET | Native representation of IPv4 and IPv6 addresses |
| VARCHAR | Source names, threat names, and operation statuses |
| TEXT | Optional threat descriptions |
| TIMESTAMPTZ | Historical assessment and operation timestamps |

The use of the PostgreSQL `INET` type provides a domain-specific representation of network addresses rather than storing them exclusively as arbitrary text.

Generated integer identity columns provide surrogate identifiers for the principal entities.

The natural identifiers of IP addresses, source names, and threat-type names are additionally protected through unique constraints.

PostgreSQL automatically creates supporting indexes for primary key and unique constraints.

The current schema does not define additional explicit secondary indexes, views, or triggers.

Database creation and initial schema execution are managed through the PostgreSQL Docker container initialization mechanism.

## 1.10. SQL DML

The database access layer contains SQL operations responsible for inserting, retrieving, modifying, and analyzing information.

The following queries are extracted from `src/db.py`.

The `%s` expressions represent Psycopg parameter placeholders. Parameters are supplied separately through the Python database driver rather than directly interpolated into the SQL strings.

The query set includes six basic DML statements, one bulk deletion operation, and five more complex relational and analytical queries.

The bulk deletion operation uses `TRUNCATE` and is explicitly distinguished from a conventional row-level SQL DELETE statement.

### Q1 — Insert a New IP Address

**Functional requirements:** FR01, FR02, FR03.

**Potential user:** Collection operator.

**Purpose:** Insert previously unknown addresses while preventing duplicate entries.

```sql
INSERT INTO ip (ip)
VALUES (%s)
ON CONFLICT (ip) DO NOTHING;
```

The query uses the unique constraint on the IP address attribute.

If the same address already exists, PostgreSQL ignores the conflicting insertion instead of creating another record.

The application executes the statement for each collected address and counts newly inserted records.

### Q2 — Create an Import Operation

**Functional requirement:** FR09.

**Potential user:** Collection operator.

**Purpose:** Register a new operation before external data processing begins.

```sql
INSERT INTO import_run (source_id, status)
VALUES (%s, %s)
RETURNING id;
```

The initial operation status is `running`.

The `RETURNING` clause provides the generated identifier, allowing subsequent operation results to reference the corresponding import record.

### Q3 — Update Import Operation Results

**Functional requirement:** FR09.

**Potential user:** Operator monitoring data collection.

**Purpose:** Record the final result of an import operation.

```sql
UPDATE import_run
SET status = %s,
    records_imported = %s,
    finished_at = clock_timestamp()
WHERE id = %s;
```

The query updates the operation status, the number of persisted records, and the actual completion timestamp.

The surrounding service logic determines whether the operation is marked as successful or failed.

### Q4 — Insert a Historical Reputation Assessment

**Functional requirements:** FR04, FR05.

**Potential user:** Cybersecurity analyst.

**Purpose:** Preserve reputation information obtained from an external provider.

```sql
INSERT INTO history (
    ip_id,
    source_id,
    import_id,
    risk,
    reports
)
VALUES (%s, %s, %s, %s, %s);
```

The query creates a separate historical assessment instead of overwriting previously stored information.

The assessment timestamp is automatically supplied by the database default.

This operation supports the accumulation of historical intelligence information.

### Q5 — Retrieve an IP Identifier

**Functional requirement:** FR07.

**Potential user:** Analyst searching for a specific address.

**Purpose:** Resolve an IP address to its internal database identifier.

```sql
SELECT id
FROM ip
WHERE ip = %s;
```

The unique address constraint ensures that no more than one matching registry entry exists.

The retrieved identifier can subsequently be used to access historical information.

### Q6 — Retrieve an Intelligence Source Identifier

**Functional requirements:** FR01, FR04, FR09.

**Potential user:** Operator initiating an import or enrichment operation.

**Purpose:** Identify the canonical database record representing an external intelligence provider.

```sql
SELECT id
FROM source
WHERE source = %s;
```

The query allows the application to reference providers through their internal identifiers rather than repeatedly storing provider names.

If the requested source is not found, the application raises an error.

### Q7 — Reset Collected Database Records

**Functional requirement:** FR12.

**Potential user:** Local database operator.

**Purpose:** Remove collected data while preserving reference dictionaries.

```sql
TRUNCATE TABLE
    history_threat,
    history,
    import_run,
    ip
RESTART IDENTITY;
```

The operation clears collected IP addresses, reputation assessments, import history, and classification associations.

The `RESTART IDENTITY` clause resets the identity sequences associated with the truncated tables.

The `source` and `threat_type` relations remain unchanged.

All affected dependent and parent tables are included in the same statement to respect foreign key relationships.

Although this operation implements the user-level deletion scenario, `TRUNCATE` is not a conventional row-level DELETE DML statement.

### Q8 — Retrieve Historical Reputation Information

**Functional requirements:** FR05, FR07.

**Potential user:** Cybersecurity analyst.

**Purpose:** Retrieve the reputation history of a selected IP address together with readable intelligence provider names.

```sql
SELECT
    s.source,
    h.risk,
    h.reports,
    h.checked_at
FROM history AS h
JOIN source AS s
    ON h.source_id = s.id
WHERE h.ip_id = %s
ORDER BY h.checked_at DESC;
```

The query uses an inner join to combine historical assessments with source definitions.

The results are ordered from the most recent assessment to the oldest assessment.

This query illustrates the practical benefit of separating source information into an independent relation.

If multiple assessments share the same timestamp, the query does not define an additional deterministic ordering between them.

### Q9 — Prioritize IP Addresses for Reputation Enrichment

**Functional requirement:** FR04.

**Potential user:** Operator initiating reputation enrichment.

**Purpose:** Select addresses that have never been assessed or whose latest assessments are comparatively old.

```sql
SELECT ip.ip
FROM ip
LEFT JOIN history
    ON ip.id = history.ip_id
GROUP BY ip.id, ip.ip
ORDER BY
    MAX(history.checked_at) ASC NULLS FIRST,
    ip.id ASC
LIMIT %s;
```

This query combines:

- LEFT JOIN.
- GROUP BY.
- Aggregate function MAX.
- Explicit NULL ordering.
- Bounded result size.

The LEFT JOIN preserves addresses without historical assessments.

For such addresses, the maximum assessment timestamp is NULL.

The `NULLS FIRST` clause prioritizes previously unchecked addresses.

Previously checked addresses are subsequently ordered according to their oldest latest assessment.

This reduces unnecessary repeated checks of recently enriched addresses and provides a simple prioritization strategy without requiring an additional scheduling relation.

### Q10 — Calculate Risk Category Distribution

**Functional requirements:** FR06, FR10, FR11.

**Potential user:** Analyst examining the overall distribution of reputation levels.

**Purpose:** Count addresses according to their latest available reputation assessment.

```sql
SELECT
    COUNT(*) FILTER (
        WHERE latest.risk >= 75
    ) AS high,

    COUNT(*) FILTER (
        WHERE latest.risk BETWEEN 25 AND 74
    ) AS medium,

    COUNT(*) FILTER (
        WHERE latest.risk BETWEEN 0 AND 24
    ) AS low,

    COUNT(*) FILTER (
        WHERE latest.checked_at IS NULL
    ) AS unchecked,

    COUNT(*) FILTER (
        WHERE latest.checked_at IS NOT NULL
        AND latest.risk IS NULL
    ) AS unknown

FROM ip

LEFT JOIN (
    SELECT DISTINCT ON (ip_id)
        ip_id,
        risk,
        checked_at
    FROM history
    ORDER BY
        ip_id,
        checked_at DESC,
        id DESC
) AS latest

ON ip.id = latest.ip_id;
```

The query uses the PostgreSQL-specific `DISTINCT ON` construction to retrieve the latest assessment for each IP address.

Ordering by `checked_at DESC, id DESC` ensures deterministic selection when several records share the same timestamp.

The LEFT JOIN preserves addresses that have not yet been enriched.

Conditional aggregation through `COUNT(*) FILTER` calculates several categories within a single SQL statement.

The result can be directly used to construct the risk distribution chart.

The query distinguishes:

- Addresses with no historical assessment.
- Addresses with a historical assessment whose risk value is unknown.

It does not aggregate older risk assessments as if they represented the current state.

### Q11 — Construct a Reputation Score Histogram

**Functional requirement:** FR11.

**Potential user:** Analyst investigating the distribution of reputation scores.

**Purpose:** Count the latest available reputation scores across ten numerical intervals.

```sql
WITH latest AS (
    SELECT DISTINCT ON (ip_id)
        ip_id,
        risk
    FROM history
    ORDER BY
        ip_id,
        checked_at DESC,
        id DESC
),

histogram AS (
    SELECT
        LEAST(
            WIDTH_BUCKET(risk, 0, 100, 10),
            10
        ) AS bucket,

        COUNT(*) AS ip_count

    FROM latest

    WHERE risk IS NOT NULL

    GROUP BY bucket
)

SELECT
    buckets.bucket,
    COALESCE(histogram.ip_count, 0) AS ip_count

FROM generate_series(1, 10) AS buckets(bucket)

LEFT JOIN histogram
    ON buckets.bucket = histogram.bucket

ORDER BY buckets.bucket;
```

This query demonstrates several advanced SQL mechanisms:

- Common Table Expressions.
- Latest-record selection.
- Numerical bucketing.
- Aggregate functions.
- Generated value series.
- Outer joins.
- NULL handling.

The `WIDTH_BUCKET` function divides the reputation score range into numerical intervals.

The `LEAST` function ensures that a reputation score of exactly 100 is included in the final interval rather than creating an additional overflow bucket.

The `generate_series` function constructs all ten histogram intervals independently of the observed data.

The LEFT JOIN ensures that intervals without observations remain present in the result.

The `COALESCE` function converts missing aggregate counts into zero.

This allows the frontend to display a complete histogram without constructing missing intervals independently.

The histogram excludes unknown reputation values.

### Q12 — Analyze Import Activity by Date and Source

**Functional requirements:** FR09, FR11.

**Potential user:** Operator monitoring collection and enrichment activity.

**Purpose:** Analyze the number of successfully persisted records over a selected period for each intelligence source.

```sql
WITH dates AS (
    SELECT generate_series(
        CURRENT_DATE - (%s - 1),
        CURRENT_DATE,
        INTERVAL '1 day'
    )::date AS day
),

activity AS (
    SELECT
        finished_at::date AS day,
        source_id,
        SUM(records_imported) AS records

    FROM import_run

    WHERE status = 'success'
        AND finished_at >= CURRENT_DATE - (%s - 1)
        AND finished_at < CURRENT_DATE + 1

    GROUP BY
        finished_at::date,
        source_id
)

SELECT
    dates.day,
    source.source,
    COALESCE(activity.records, 0) AS records

FROM dates

CROSS JOIN source

LEFT JOIN activity
    ON dates.day = activity.day
    AND source.id = activity.source_id

ORDER BY
    dates.day,
    source.source;
```

The query generates all dates within the selected analytical period.

A CROSS JOIN combines each date with every defined intelligence source.

Successful import activity is aggregated by date and source.

A LEFT JOIN preserves date-source combinations for which no successful operations occurred.

The result provides a complete time series suitable for comparative visualization.

However, the recorded counts have different meanings depending on the provider:

- DShield counts newly inserted unique IP addresses.
- AbuseIPDB counts successfully persisted reputation assessments.

These metrics represent different types of database activity and should not be interpreted as directly equivalent measures of malicious activity.

### Additional Implemented Analytical Operations

The application also provides:

- Daily historical reputation check activity.
- Ranking of IP addresses by their latest available report count.
- Aggregate dashboard statistics.
- Paginated IP retrieval with optional reputation filtering.

These operations complement the representative SQL query set presented above.

### Interpretation of Analytical Results

The current reputation assessment is selected across all available historical assessments of an IP address.

This is appropriate for the implemented configuration because AbuseIPDB is currently the only operational provider that writes reputation assessments.

If additional reputation providers are integrated, their scoring methodologies may differ. Selecting the latest assessment across all sources would then require reconsideration.

A possible future approach would involve maintaining source-specific assessments and calculating an additional composite reputation indicator.

The original provider values should remain available independently of such a derived indicator.

Daily reputation check activity counts historical assessment records rather than distinct IP addresses.

Top-reported address analysis ranks the latest available report counts rather than summing report counts across all historical assessments.

This distinction is important because external report totals may overlap between successive assessments. Summing them could result in double counting.

The dashboard queries use deterministic latest-record selection through timestamps and history identifiers. However, the detailed history query orders records only by timestamp, creating a potential ordering ambiguity when multiple assessments share the same timestamp.

## 1.11. Transactions

Transaction management is an important component of the ThreatScope architecture because several operations involve multiple related database modifications.

Without appropriate transaction boundaries, the system could preserve partially completed data collection operations or inconsistent operation metadata.

### DShield Import Transaction

A DShield import operation consists of the following stages:

1. Initialize the intelligence source dictionary.
2. Commit source initialization.
3. Create an import operation with the `running` status.
4. Commit the operation record.
5. Retrieve IP addresses from DShield.
6. Insert previously unknown IP addresses.
7. Update the import status and persisted-record count.
8. Commit the collected data and successful operation result.

The main data insertion operation and successful status update belong to the same transaction.

If a handled network or database error occurs:

1. The main transaction is rolled back.
2. The import operation is updated to `failed`.
3. The persisted-record count is set to zero.
4. The failure status is committed separately.

The separate initial commit ensures that the attempted operation remains identifiable even if subsequent data processing fails.

The atomic grouping of IP insertion and the successful operation update prevents the operation log from reporting success for partially persisted results.

### AbuseIPDB Enrichment Transaction

The reputation enrichment process consists of the following stages:

1. Verify that an API key is configured.
2. Select a bounded batch of IP addresses.
3. Initialize the source dictionary if necessary.
4. Commit source initialization.
5. Create a `running` import operation.
6. Commit the operation record.
7. Request reputation assessments from AbuseIPDB.
8. Insert historical assessment records.
9. Update the operation status and persisted-record count.
10. Commit the batch.

If the API key is absent or there are no addresses to enrich, the service returns without creating a new import operation.

All historical assessment insertions belonging to a successfully completed batch are committed together with the final successful operation status.

If a handled error occurs during the batch, the database modifications are rolled back.

For example, assume that the application attempts to enrich five IP addresses.

The first four external requests succeed, but the fifth request fails.

Under the implemented transaction policy:

- Historical assessment insertions from the current batch are rolled back.
- The operation is recorded as failed.
- The number of successfully persisted records is recorded as zero.

This strategy provides an all-or-nothing persistence policy for each enrichment batch.

External HTTP requests cannot be rolled back. Successfully completed requests may therefore consume API quota even when the corresponding local database changes are subsequently cancelled.

The current implementation may also hold a database transaction open while subsequent external requests are being processed.

### Justification of Transaction Boundaries

The selected transaction structure separates operation registration from data persistence.

If the initial operation record and all collected data were stored in one transaction, a rollback could remove the entire record of the failed attempt.

By committing the initial operation separately, the application preserves information about attempted operations.

The main persistence transaction then ensures consistency between collected records and their corresponding successful operation status.

Failure recording is performed after rollback in a separate transaction.

This design provides operational traceability without sacrificing atomic persistence of the collected batch.

### Import Lifecycle Limitations

The implemented transaction policy handles expected request and database failures.

However, unexpected process termination, database connection loss, or an error during the failure-status update may leave an operation in the `running` state.

Therefore, atomic batch persistence does not guarantee that every attempted operation eventually receives a terminal status.

The system does not implement a recovery scheduler for abandoned operation records.

### Database Reset Transaction

The database reset operation uses one PostgreSQL `TRUNCATE` statement affecting:

- `history_threat`
- `history`
- `import_run`
- `ip`

The affected identity sequences are restarted.

The source and threat-type dictionaries remain unchanged.

PostgreSQL supports transactional TRUNCATE operations. The reset service commits the operation when successful and rolls it back if a database error occurs.

The reset operation can acquire table-level locks that temporarily block concurrent reads.

The application requires an explicit confirmation value before executing the reset. This confirmation mechanism reduces accidental deletion but is not a replacement for access control.

### Concurrent Access and Advisory Locks

ThreatScope implements a shared session-level PostgreSQL advisory lock to coordinate conflicting mutation operations.

The lock is acquired using:

```sql
SELECT pg_try_advisory_lock(1001);
```

It is released using:

```sql
SELECT pg_advisory_unlock(1001);
```

The following API operations use the same lock identifier:

- DShield import.
- AbuseIPDB enrichment.
- Database reset.

If one of these operations is already executing, another conflicting operation is rejected with HTTP status code 409.

For example:

| Operation | Result |
|---|---|
| DShield import | Running |
| Concurrent AbuseIPDB enrichment | Rejected |
| Concurrent database reset | Rejected |
| Read-only statistics request | Does not acquire the advisory lock |

The lock is session-level rather than transaction-level.

This distinction is important because the service operations perform multiple intermediate commits.

A transaction-level lock would be released when its transaction commits and would not automatically protect the complete multi-transaction operation.

A session-level lock remains active across these commits.

The API uses a `finally` block to roll back any remaining open transaction and release the advisory lock.

Advisory locks are cooperative mechanisms. They do not prevent arbitrary database modifications by code that does not follow the locking convention.

The current command-line entry point does not acquire this API-level operation lock.

### Isolation and Read Consistency

The application does not explicitly configure a transaction isolation level.

Under PostgreSQL's default Read Committed isolation level, each SQL statement obtains a snapshot of committed database state at the beginning of the statement.

Some dashboard statistics are retrieved through several separate SQL statements.

Therefore, if another transaction commits between these statements, different statistics may reflect slightly different committed database states.

The same limitation applies to several independently executed dashboard API requests.

The application does not claim that the entire dashboard is generated from one globally consistent snapshot.

### Timestamp Semantics

Historical assessment timestamps and import start timestamps use:

```sql
CURRENT_TIMESTAMP
```

Import completion timestamps are obtained using:

```sql
clock_timestamp()
```

In PostgreSQL, `CURRENT_TIMESTAMP` represents the start time of the current transaction.

Therefore, several historical assessments inserted within the same transaction may receive identical timestamps even when their corresponding external requests occurred sequentially.

The `clock_timestamp()` function returns the actual current time at the moment of evaluation.

Its use for operation completion provides a more accurate representation of the time at which an import is finalized.

Latest-per-IP analytical queries additionally use the history identifier as a deterministic tie-breaker.

Daily aggregation depends on the PostgreSQL session's date and timezone context, while frontend timestamps may be displayed using the browser's local timezone.

### Verification Scope

The repository contains exploratory SQL scripts and a manual transaction demonstration.

These materials illustrate selected database concepts but do not constitute a comprehensive automated test suite.

The manual transaction example demonstrates commit and rollback behavior through database operations and printed results.

An exploratory IP query contains an incorrectly ordered JOIN clause and is not part of the operational SQL access layer.

No complete automated transaction, concurrency, or performance verification is claimed in this report.

## 1.12. User Interface

Although the development of a user interface is optional under the project requirements, ThreatScope includes a functional browser-based interface that demonstrates the practical use of the relational database and its analytical capabilities.

The interface is divided into five principal sections.

### Dashboard

Displays aggregate database statistics, including:

- Number of stored IP addresses.
- Number of historical reputation checks.
- Number of import operations.
- Number of high-risk addresses.

The dashboard provides a general overview of the database contents.

### Analytics

Provides graphical representations of analytical SQL query results:

- Risk category distribution.
- Reputation score histogram.
- Daily reputation check activity.
- Import activity by data source.
- Most reported IP addresses.

The analytical results are calculated by PostgreSQL and visualized through the frontend.

### IP Intelligence

Allows the user to browse stored addresses, search for a specific address, filter results by reputation category, and examine historical reputation assessments.

Historical information is presented through a data table and charts illustrating changes in reputation scores and report counts.

### Import History

Displays recorded data collection and enrichment operations, including:

- Intelligence sources.
- Execution statuses.
- Start and completion timestamps.
- Persisted-record counts.

This section provides an interface for monitoring data collection activity and identifying recorded failures.

### Database Management

Provides a controlled mechanism for resetting collected database contents.

The operation requires explicit confirmation to reduce the possibility of accidental data removal.

### Integration Settings

The application also includes a settings interface for configuring and removing the AbuseIPDB API key.

The key is verified through an external API request before being accepted by the application.

The settings interface displays whether an API key is configured without returning its stored value.

### Interface Architecture

The user interface communicates with the backend through a REST API.

Analytical processing and persistent data management are performed by PostgreSQL, while the frontend is responsible for user interaction and visualization.

Chart.js is loaded through a content delivery network. Consequently, chart availability depends on the accessibility of the external visualization resource.

The frontend provides alternative table-based access to historical information if chart rendering is unavailable.

The application health endpoint reports application availability but does not independently verify database readiness.

The user interface demonstrates how relational database operations can be integrated into a practical Threat Intelligence application.

---

# 2. AI Usage Appendix

## 2.1. Representative Fragments of Work with the Primary AI Model

AI assistance was used during project development and subsequent analysis of the database architecture.

The interaction included discussion of functional requirements, data organization, SQL operations, architectural alternatives, transaction management, and the interpretation of implemented functionality.

The purpose of this section is to demonstrate critical interaction with AI rather than merely reproduce generated implementation material.

The following technical discussions are genuine retrospective design discussions from the report-preparation stage. They illustrate relevant engineering questions, but additional original development-stage dialogue fragments are required to fully satisfy the requirement for three or four complete prompt-response-follow-up sequences from different project stages.

### Discussion 1 — Historical Data Preservation

The project analysis considered whether repeated external data collection should replace previously stored IP addresses or accumulate them.

The project author explained:

> потому что для аналитики изменения показателей важно иметь прошлую информацию и если вчера айпи был подозрительным а сегодня уже нет, то мы должны иметь возможность это увидеть, так же идея нашей базы данных как отдельной платформы уже несет в себе цель хранения данных для их последующего анализа

The AI model distinguished between two different events:

- An address disappearing from an external feed.
- An address receiving a lower reputation assessment.

It explained that absence from a bounded DShield feed does not necessarily indicate that an address has become safe.

This distinction helped clarify the analytical objectives of the database.

The discussion also identified that the existing implementation preserves unique addresses but does not separately record each repeated appearance in DShield.

#### Analysis

The useful contribution of the AI model was the distinction between historical reputation analysis and feed-observation frequency analysis.

The current implementation supports the former but does not fully support the latter.

The project author subsequently clarified that repeated feed observations would be analytically useful.

However, because the project implementation was finalized, this functionality was treated as a possible extension rather than introduced into the existing schema.

### Discussion 2 — Determining the Current Reputation Score

The project analysis considered whether the current reputation category should be determined by the latest available assessment, an average historical score, or the maximum historical score.

The project author stated:

> лейтест риск должен определять текущую категорию риска тк пользователь всегда хочет иметь актуальные данные проверки и в случае когда он сам вводит айпи на проверку ему важна последняя проверка, средний показатель хорош для последующей аналитики, но текущий статус определяется последней проверкой

The AI model supported the distinction between current reputation and historical characteristics.

It additionally clarified that the latest available assessment represents the latest known information rather than a guarantee of an IP address's real-time reputation.

The model also identified that the current IP lookup operation retrieves stored information rather than independently triggering a new external assessment for the searched address.

#### Analysis

This discussion supports the implemented architecture in which the current reputation score is derived from historical assessment records rather than stored separately in the IP registry.

The useful criticism was the clarification that database freshness and actual real-time conditions are not equivalent.

It also prevented the report from incorrectly claiming functionality that is not implemented by the current IP lookup endpoint.

### Discussion 3 — Repeated Assessments with Identical Values

The project author initially suggested that identical consecutive reputation assessments should not necessarily be stored:

> Только одну тк это поможет сэкономить место и не скажется на результате

The AI model challenged this assumption by providing the following hypothetical example.

| Date | Reputation Score |
|---|---|
| Day 1 | 90 |
| Day 2 | 90 |
| Day 3 | 90 |
| Day 4 | 90 |
| Day 5 | 20 |

If all five observations are retained, their arithmetic mean is:

(90 + 90 + 90 + 90 + 20) / 5 = 76

If only changes are retained, the remaining values are 90 and 20, producing an unweighted mean of:

(90 + 20) / 2 = 55

The AI model explained that deleting repeated observations could affect statistical interpretation and remove information about the actual frequency and timing of assessments.

The project author subsequently clarified that the implementation should remain unchanged and that such discussions should be used exclusively for academic analysis.

#### Analysis

This discussion illustrates a genuine disagreement between the initial proposal and the AI model's analysis.

The useful AI contribution was identifying that identical reputation values do not necessarily represent identical assessment events.

A separate assessment can provide meaningful information even when the returned numerical values have not changed.

A more sophisticated change-only representation could preserve additional timing or frequency information, but it would require further design decisions and query logic.

The implemented append-oriented history structure is retained.

### Discussion 4 — Verification of Database Integrity Constraints

During report preparation, the project author provided access to the private GitHub repository so that the final implementation could be compared with earlier architectural descriptions.

After inspecting the final SQL schema, the AI model identified that the `history.reports` attribute did not contain the previously assumed constraint:

```sql
CHECK (reports >= 0)
```

The actual implementation contains:

```sql
reports INT
```

The model also identified that `import_run.source_id` is nullable in the final schema.

#### Analysis

This verification demonstrated the importance of inspecting the actual source code instead of relying exclusively on earlier plans or AI-generated descriptions.

The missing report-count constraint is described as a limitation of the implemented schema.

The nullable import source is reflected in the final relationship cardinalities.

No database constraints were added during report preparation.

### Completion Note

The discussions above must not be presented as a fully completed record of the original development-stage interactions.

Before submission, three or four complete representative dialogue sequences should be selected from genuine project conversations, each including:

- The original user prompt.
- The relevant AI response.
- The subsequent clarifying, critical, or corrective user prompt.
- A short evaluation of the usefulness and limitations of the response.

The retrospective technical discussions presented above may be incorporated where complete genuine dialogue sequences are available.

No unavailable dialogue is reconstructed or fabricated.

## 2.2. Independent Verification by a Second Model

**Status: pending independent review.**

An independent second-model review is required to evaluate the relational design from an alternative perspective.

The review should examine the final implementation rather than assume that the conclusions of the primary AI model are correct.

The materials supplied to the independent reviewer should include:

- Domain description.
- Functional requirements.
- Final relational schema.
- SQL DDL.
- Representative SQL queries.
- Transaction management implementation.
- Relevant application source code.
- Current academic report.

### Proposed Independent Review Prompt

You are a senior relational database architect acting as an independent academic reviewer.

I am providing you with the academic report and source code of ThreatScope, an educational IP Threat Intelligence platform implemented using PostgreSQL and Python.

Your task is to critically evaluate the implemented relational database design.

Identify at least five concrete weaknesses, potential errors, or controversial architectural decisions.

Pay particular attention to:

1. Functional and multivalued dependencies.
2. Normalization, including 3NF and BCNF.
3. Entity relationships and cardinalities.
4. Missing integrity constraints.
5. Potential insertion, update, and deletion anomalies.
6. Correctness and efficiency of SQL queries.
7. Transaction boundaries and atomicity.
8. Concurrent database access.
9. Scalability and performance.
10. Alternative database design approaches.

For each finding, provide:

- The affected table, relationship, constraint, or SQL operation.
- A detailed explanation of the problem.
- A concrete scenario in which the problem may occur.
- A possible alternative solution.
- The advantages and disadvantages of that solution.
- An assessment of the issue's significance for an educational database project.

Distinguish actual implementation errors from reasonable engineering compromises.

Do not assume that the existing academic report is correct. Independently verify its conclusions against the provided source code.

The project implementation is finalized. Your task is to evaluate and analyze it, not to modify it.

### Independent Review Results

**Reviewing AI model:** [To be completed]

**Review date:** [To be completed]

**Source revision reviewed:** c2889fb33667f907fcfd1f7aeb6563f3fd68f917

**Materials supplied:** [To be completed]

**Reviewer findings:** [Insert the actual independent review results.]

The independent reviewer findings must be added after the review has been conducted.

## 2.3. Team Comment on AI Usage

### Evaluation of the Primary AI Model

AI assistance was useful for examining the relationship between domain requirements and relational database implementation.

In particular, the analysis helped clarify:

- The distinction between IP collection and historical reputation assessment.
- The analytical importance of preserving separate assessment events.
- The difference between SQL-enforced constraints and application-level assumptions.
- The conditional redundancy associated with direct source references and import references.
- The importance of transactional boundaries and operation traceability.
- The limitations of deriving current reputation from multiple potentially incompatible intelligence providers.

However, AI-generated descriptions were not automatically treated as authoritative.

For example, earlier descriptions assumed that the report-count attribute was protected by a nonnegative CHECK constraint.

Inspection of the final SQL schema demonstrated that this constraint was absent.

This illustrates why architectural claims must be verified against the actual implemented database.

Similarly, a well-separated relational schema should not automatically be described as satisfying BCNF without examining all relevant semantic dependencies.

AI assistance was therefore used not only for explanation and implementation support, but also for identifying assumptions that required verification.

### Retained Implementation Decisions

The project implementation was finalized before the preparation of the academic report.

Consequently, the identified limitations and alternative solutions are documented rather than automatically introduced into the database.

This approach preserves the distinction between analyzing an implemented system and describing an idealized system that was never developed.

Potential extensions include additional integrity constraints, detailed DShield observation tracking, further reputation providers, improved indexing, and more flexible processing of partially successful operations.

These extensions remain outside the implemented scope.

### Response to Independent AI Review

**Status: pending.**

The final evaluation of the second model's remarks will be completed after the independent review.

For each reviewer finding, the project author should identify:

- Whether the remark is technically correct.
- Whether the problem is relevant to the implemented educational system.
- Whether the proposed alternative offers meaningful benefits.
- Why the existing implementation is retained or why an analytical conclusion is revised.

No feedback from an independent reviewer is claimed before that review has taken place.

---

# 3. Controversial Design Decisions

Relational database design involves selecting between alternative representations and implementation strategies.

The following decisions describe meaningful alternatives to the implemented architecture and evaluate their respective advantages and disadvantages.

These justifications represent a retrospective engineering analysis of the implemented design.

## 3.1. Preservation of Historical Assessments

### Implemented Decision

Each reputation assessment is stored as a separate historical record.

The current displayed reputation score is derived from the most recent available assessment.

### Alternative

Store only the current reputation score directly in the `ip` relation.

Another alternative would be to maintain both the historical records and a cached current reputation score.

### Justification

Storing only the current reputation score would simplify retrieval but eliminate previous reputation information.

This would contradict the analytical purpose of ThreatScope.

Maintaining both a historical record and a separate cached current value could improve read performance but would introduce data duplication.

Every new assessment would require an additional synchronized update.

If the current score were not updated correctly, the cached value could disagree with the actual latest historical assessment.

The implemented design avoids this additional consistency requirement by deriving the current score from historical data.

### Trade-Off

Repeated latest-per-IP queries become more expensive as the historical dataset grows.

Additional indexing or a transactionally maintained cache could improve performance in a larger implementation.

For the current educational workload, deriving the latest value directly from historical records is a defensible approach.

## 3.2. Direct Source Reference and Optional Import Membership

### Implemented Decision

The `history` relation contains both:

- `source_id`
- `import_id`

The source identifier is mandatory, while the import identifier is optional.

### Alternative

Remove `source_id` from the history relation and determine the intelligence source exclusively through `import_run`.

### Justification

The direct source reference allows a historical assessment to identify its provider independently of a specific import operation.

This provides structural support for potential standalone reputation assessments.

It also simplifies queries that retrieve historical records together with their source names.

However, the current enrichment implementation creates a corresponding import operation for every persisted batch.

The structural flexibility of standalone assessments is therefore not currently exposed as a separate application feature.

### Trade-Off

The implemented structure introduces conditional redundancy.

When an assessment belongs to an import, both the assessment and the import identify a source.

The schema does not directly enforce agreement between these identifiers.

Removing the direct source reference would reduce this redundancy but require every assessment to belong to a run or require another mechanism for representing standalone assessments.

The existing design retains structural flexibility while leaving source agreement as an application-level consistency responsibility.

## 3.3. Unique IP Registry Instead of Complete DShield Observation History

### Implemented Decision

DShield collection inserts previously unseen IP addresses into the primary registry.

Repeated appearances of existing addresses do not create additional IP records.

### Alternative

Introduce a separate observation relation connecting each IP address to every import operation in which it appears.

A possible conceptual relation would be:

`ip_observation(ip_id, import_id)`

This relation could record repeated appearances without duplicating the IP registry.

### Justification

The implemented design provides a simple and effective mechanism for accumulating unique IP addresses.

Duplicate prevention is handled directly by PostgreSQL through unique constraints and conflict handling.

This approach is sufficient for building a registry of addresses for subsequent reputation enrichment.

### Trade-Off

The database cannot determine:

- Every DShield import in which a particular address appeared.
- The exact first appearance of an address in a DShield feed.
- The frequency of repeated appearances.
- Which specific addresses contributed to a particular import's newly inserted record count.

A separate observation relation would provide stronger source provenance and additional analytical capabilities.

However, it would increase schema complexity, storage requirements, and ingestion responsibilities.

The current implementation prioritizes unique address collection and historical reputation analysis rather than complete feed-observation tracking.

## 3.4. Atomic Batch Enrichment

### Implemented Decision

All reputation assessments belonging to one enrichment batch are persisted within one main transaction.

The successful operation status and collected results are committed together.

### Alternative

Commit each reputation assessment individually and support partially successful enrichment operations.

### Justification

The implemented approach provides simple batch semantics.

A completed successful batch contains its complete set of persisted assessments.

A handled failure rolls back the batch and records zero successfully persisted results.

This prevents ambiguous partially completed operations within the current status model.

### Trade-Off

If an error occurs near the end of a batch, previously retrieved assessments from the same batch are discarded from local persistence.

External API requests that have already occurred may still consume API quota.

Individual commits could preserve successful assessments and reduce transaction duration.

However, such a design would require additional operation states, progress tracking, partial result accounting, and recovery policies.

The implemented approach prioritizes simple transactional consistency over partial-result preservation.

## 3.5. Global Session-Level Advisory Lock

### Implemented Decision

One PostgreSQL session-level advisory lock coordinates DShield imports, AbuseIPDB enrichment, and database reset operations.

### Alternatives

Possible alternatives include:

- Frontend-only operation blocking.
- Python process-level synchronization.
- Transaction-level advisory locks.
- Fine-grained row-level locking.
- Background task queues.

### Justification

Frontend-only blocking would not reliably coordinate requests originating from multiple browser sessions or independent API clients.

A process-level synchronization mechanism would depend on application process architecture.

PostgreSQL advisory locks provide coordination through the central database.

The session-level mechanism is particularly appropriate for the current transaction structure because the operation performs several intermediate commits.

A transaction-level advisory lock would not automatically survive those commits.

### Trade-Off

The global lock serializes otherwise potentially independent mutation operations and therefore limits write concurrency.

It also requires all participating application paths to follow the same locking convention.

A more advanced system could use finer-grained work coordination, particularly when multiple independent enrichment workers are required.

For the current local educational application, a single shared lock provides a comparatively simple concurrency control mechanism.

## 3.6. Surrogate Keys and Unique Natural Identifiers

### Implemented Decision

The principal database entities use generated integer primary keys.

Natural identifiers, such as IP addresses and source names, are additionally protected by unique constraints.

### Alternative

Use natural identifiers directly as primary keys and foreign keys.

For example, the IP address itself could serve as the primary key of the IP registry.

### Justification

Integer identifiers provide a uniform mechanism for referencing independently stored entities.

They keep relationship attributes compact and avoid propagating changes to source or threat names through all referencing records.

Natural identifiers remain unique and therefore cannot be duplicated through the creation of different surrogate identities.

### Trade-Off

Surrogate keys introduce additional lookup operations and joins.

They also require separate uniqueness constraints on meaningful domain identifiers.

The implemented design combines surrogate identifiers with natural uniqueness constraints to maintain both relationship consistency and domain-level duplicate prevention.

## 3.7. Separate Threat Classification Entities

### Implemented Decision

Threat classifications are represented through:

- `threat_type`
- `history_threat`

This structure supports a many-to-many relationship between historical assessments and threat definitions.

### Alternatives

Possible alternatives include:

- Store one threat identifier directly in each historical assessment.
- Store several threat names in a text or JSON attribute.
- Omit threat classification relations until the functionality is implemented.

### Justification

A historical assessment may conceptually be associated with several threat classifications.

A separate association relation provides a normalized representation of this relationship.

Threat definitions remain independent, and the same definition can be associated with several historical assessments without duplication.

The structure also permits historical assessments to exist without classification.

### Trade-Off

The current ingestion workflow does not populate these relations.

Consequently, the database contains structural support for functionality that is not currently exposed through the application.

Removing unused relations would simplify the implemented prototype.

Retaining them provides a foundation for future classification functionality but increases the conceptual size of the schema.

The project treats this structure as an architectural extension capability rather than completed threat classification functionality.

## 3.8. Process-Local API Key Storage

### Implemented Decision

The AbuseIPDB API key is maintained in server process memory.

It is not intentionally persisted in the database or browser storage.

### Alternative

Store the credential in a persistent encrypted configuration mechanism or external secret-management service.

### Justification

Process-local storage avoids adding confidential external credentials to the relational database.

It also simplifies the configuration process for a local educational application.

The single-worker deployment is compatible with this storage mechanism.

### Trade-Off

The key must be configured again after the application process restarts.

Separate worker processes would not automatically share the credential.

Persistent secret management would improve operational convenience and support more complex deployment architectures.

However, it would introduce additional security and configuration responsibilities.

The implemented approach is appropriate for a locally exposed educational prototype but is not intended to represent a complete production credential-management architecture.

---

# Conclusion

ThreatScope demonstrates the practical application of relational database principles within an implemented IP Threat Intelligence system.

The database architecture supports the collection of unique IP addresses, preservation of historical reputation assessments, monitoring of import operations, and execution of analytical SQL queries.

The relational design separates independently existing entities and represents their relationships through primary keys, foreign keys, unique constraints, and a many-to-many association relation.

The normalization process addresses several important insertion, update, and deletion anomalies.

The system additionally demonstrates transaction management through atomic batch persistence and operation-status recording, as well as application-level concurrency coordination through PostgreSQL session-level advisory locks.

The implemented functionality extends beyond basic database operations by incorporating external intelligence providers, a REST API, containerized deployment, and a browser-based analytical interface.

The analysis also identifies several limitations:

- Incomplete preservation of repeated DShield feed observations.
- Conditional source redundancy in run-linked historical assessments.
- Selected domain constraints that are not enforced directly by SQL.
- Limited operation recovery mechanisms.
- Potential performance limitations as historical data grows.
- Structural threat classification support without an implemented classification workflow.

These limitations do not invalidate the principal relational architecture, but they identify areas where a larger or production-oriented implementation would require further engineering consideration.

The project demonstrates that effective relational database design involves balancing normalization, integrity, analytical capabilities, implementation complexity, and operational requirements.

The final implementation represents an educational Threat Intelligence platform with a substantial relational database component and practical application of database design principles.

---

# References

## Project Source Code

All repository references identify the analyzed source revision rather than the moving main branch. Access requires authorization to the private repository.

1. [Database schema — database/schema.sql](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/database/schema.sql)

2. [Database operations — src/db.py](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/src/db.py)

3. [Service logic and transactions — src/services.py](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/src/services.py)

4. [API implementation — src/api.py](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/src/api.py)

5. [DShield integration — src/dshield.py](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/src/dshield.py)

6. [AbuseIPDB integration — src/abuseipdb.py](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/src/abuseipdb.py)

7. [API key configuration — src/config.py](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/src/config.py)

8. [Database connection — src/database.py](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/src/database.py)

9. [Command-line entry point — src/main.py](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/src/main.py)

10. [Frontend interface — frontend/index.html](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/frontend/index.html)

11. [Frontend behavior — frontend/js/app.js](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/frontend/js/app.js)

12. [Docker Compose configuration](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/docker-compose.yml)

13. [Dockerfile](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/Dockerfile)

14. [Project dependencies](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/requirements.txt)

15. [Earlier database model](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/docs/IP%20Threat%20History%20Data%20Model-2026-10-22-192006.mmd)

16. [Manual transaction demonstration](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/tests/test_transaction.py)

17. [Source uniqueness demonstration](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/tests/test_source.sql)

18. [Exploratory IP query](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/tests/test_ip.sql)

## Technical Documentation

19. [PostgreSQL 17 — Constraints](https://www.postgresql.org/docs/17/ddl-constraints.html)

20. [PostgreSQL 17 — Explicit Locking and Advisory Locks](https://www.postgresql.org/docs/17/explicit-locking.html)

21. [PostgreSQL 17 — Transaction Isolation](https://www.postgresql.org/docs/17/transaction-iso.html)

22. [PostgreSQL 17 — Date and Time Functions](https://www.postgresql.org/docs/17/functions-datetime.html)

## Academic Materials

23. DSBA Databases 26/27. Group Project on Relational Database Design and SQL. Project assignment brief, `group_project.md`.

