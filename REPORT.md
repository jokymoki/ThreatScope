# ThreatScope

## Relational Database Design and Implementation of an IP Threat Intelligence Platform

**University:** HSE University  
**Course:** DSBA Databases 26/27  
**Student:** Mandrykin Andrei Evgenievich  
**Academic Group:** 245  
**Project Repository:** [ThreatScope](https://github.com/jokymoki/ThreatScope)  
**Source Revision:** c2889fb33667f907fcfd1f7aeb6563f3fd68f917  
**Submission Date:** [Submission Date]

---

# Introduction

ThreatScope is a database-driven Threat Intelligence platform designed to collect, preserve, and analyze IP address intelligence obtained from external cybersecurity providers.

The project combines relational database design, analytical SQL, transaction management, and concurrency control within a functional web application.

The central objective is to establish an independent repository of historical reputation information, enabling users to investigate changes in IP reputation and analyze aggregated intelligence data.

This report presents the domain requirements, relational schema, functional dependencies, normalization process, SQL implementation, and architectural decisions underlying ThreatScope.

The application is designed as a locally deployed, single-operator system. All implementation descriptions refer to the specified source revision.

---

# 1. Explanatory Note

## 1.1. Domain Description

### Project Overview

Threat Intelligence involves collecting and analyzing information about potential cybersecurity threats. IP address intelligence is particularly useful when investigating suspicious network activity, malicious scanning, and unauthorized access attempts.

External intelligence providers supply information about potentially suspicious addresses. ThreatScope consolidates this information within a relational database, providing a foundation for independent historical and statistical analysis.

The system integrates with two external providers:

- **DShield:** supplies IP addresses associated with reported suspicious network activity.
- **AbuseIPDB:** supplies reputation assessments and abuse report counts.

Historical preservation is central to the system. An IP address may receive different reputation assessments over time. Storing these observations independently allows users to investigate reputation changes instead of relying exclusively on the latest result.

Reputation scores and feed appearances are indicators for investigation rather than definitive proof of malicious activity.

### Target Users

| User Category | Purpose |
|---|---|
| Cybersecurity analysts | Investigate suspicious IP addresses and historical reputation |
| System administrators | Obtain contextual information about network addresses |
| Security researchers | Analyze reputation trends and aggregate intelligence data |
| Students | Explore practical applications of relational databases and Threat Intelligence |

### Key User Scenarios

1. **IP Collection:** retrieve addresses from DShield and accumulate unique records.
2. **Reputation Enrichment:** obtain reputation scores and report counts from AbuseIPDB.
3. **IP Investigation:** search for stored addresses and examine historical assessments.
4. **Statistical Analysis:** investigate reputation distributions, check activity, and import activity.
5. **Import Monitoring:** examine operation statuses, timestamps, and persisted-record counts.
6. **Database Management:** reset collected data while preserving reference dictionaries.
7. **Integration Management:** configure and manage the external API credential.

The relational database serves as the central component supporting these scenarios.

## 1.2. Functional Requirements

The following requirements define the implemented functionality of ThreatScope.

| ID | Functional Requirement | Implementation |
|---|---|---|
| FR01 | Collect IP addresses from external intelligence providers. | DShield integration |
| FR02 | Validate collected addresses and prevent duplicate registry entries. | Python validation and PostgreSQL uniqueness |
| FR03 | Accumulate previously collected IP addresses across successive imports. | Persistent IP registry |
| FR04 | Retrieve reputation scores and abuse report counts for stored addresses. | AbuseIPDB integration |
| FR05 | Preserve individual reputation assessments with their sources and timestamps. | `history` relation |
| FR06 | Determine the currently displayed risk category using the latest stored assessment. | Latest-per-IP queries |
| FR07 | Support exact IP lookup and historical reputation retrieval. | IP Intelligence API |
| FR08 | Support pagination and filtering by reputation category. | Parameterized SQL queries |
| FR09 | Record collection and enrichment operations, including statuses, timestamps, and result counts. | `import_run` relation |
| FR10 | Provide aggregate statistics describing database contents. | Dashboard queries |
| FR11 | Provide analytical information about reputation distribution, check activity, import activity, and reported addresses. | Analytics queries |
| FR12 | Reset collected data while preserving reference dictionaries. | Transactional database reset |
| FR13 | Configure, verify, and remove the AbuseIPDB API key. | Settings API |
| FR14 | Coordinate conflicting database mutation operations initiated through the API. | PostgreSQL advisory locking |

### Functional Behavior

DShield collection retrieves up to 100 valid, distinct IP addresses per operation.

Reputation enrichment processes batches of between 1 and 50 addresses. Addresses without historical assessments receive priority, followed by addresses with the oldest latest assessment.

Reputation categories are determined using the following classification:

| Category | Risk Score |
|---|---|
| Low | 0–24 |
| Medium | 25–74 |
| High | 75–100 |
| Unchecked | No historical assessment |
| Unknown | Latest assessment has a NULL risk score |

The IP list supports filtering by low, medium, high, and unchecked categories. The analytics subsystem additionally distinguishes unknown reputation values.

### Data Operations

| Operation | Application Scenario |
|---|---|
| Create | Insert addresses, reputation assessments, source definitions, and import records |
| Read | Retrieve addresses, historical assessments, operation records, and analytical statistics |
| Update | Update operation statuses, completion timestamps, and persisted-record counts |
| Delete | Reset collected database contents |

The application preserves historical assessments by appending new observations rather than overwriting existing records.

## 1.3. Non-Functional Requirements

### NFR01 — Data Integrity

The system maintains relational integrity through primary keys, foreign keys, unique constraints, NOT NULL constraints, and CHECK constraints.

Domain-specific constraints and their enforcement mechanisms are presented in Section 1.5.

### NFR02 — Transactional Consistency

Related database modifications are grouped into transactions. Collected data and successful operation results are committed together, while handled failures trigger rollback and separate failure registration.

### NFR03 — Concurrent Access

Conflicting API mutation operations are coordinated using a shared PostgreSQL session-level advisory lock.

The mechanism covers DShield collection, AbuseIPDB enrichment, and database reset operations.

### NFR04 — Performance and Resource Management

The application uses SQL-side filtering and aggregation to process intelligence information within PostgreSQL.

The following bounds control individual API requests:

| Operation | Maximum |
|---|---:|
| IP list page size | 100 addresses |
| DShield collection | 100 addresses |
| Reputation enrichment | 50 addresses |
| Analytical activity window | 90 days |
| Top-reported results | 50 addresses |

These bounds control response sizes and external requests. Historical data can accumulate independently of these limits.

Additional indexing may be considered as the historical dataset grows. Performance characteristics have not been formally benchmarked.

### NFR05 — Maintainability

The application separates database operations, transaction management, external integrations, API endpoints, and presentation.

| Component | Technology |
|---|---|
| Database | PostgreSQL 17 |
| Backend | Python 3.12 |
| API framework | FastAPI |
| Database driver | Psycopg |
| External HTTP requests | Requests |
| Frontend | HTML, CSS, JavaScript |
| Visualization | Chart.js |
| Deployment | Docker and Docker Compose |

### NFR06 — Deployment and Persistence

Docker Compose defines a standardized deployment environment consisting of an application service and a PostgreSQL service.

A persistent database volume preserves collected information between ordinary container restarts. Automatic schema initialization and database health checks support local deployment.

### NFR07 — Credential Handling

The AbuseIPDB API key is maintained in server process memory and can be configured or removed through the application settings.

The application is exposed through a local loopback address, while the database service remains within the internal container network.

### NFR08 — Operation Traceability

The import registry records the source, execution timestamps, status, and persisted-record count of collection and enrichment operations.

These records provide operational traceability and support the monitoring of successful and failed operations.

### NFR09 — External Service Reliability

External requests use timeouts of 15 seconds for DShield and 10 seconds for AbuseIPDB.

Reputation enrichment is processed sequentially in bounded batches. Transactional error handling maintains database consistency when handled external service failures occur.

## 1.4. Preliminary Database Schema

### Initial Conceptual Model

The initial project diagram identifies four principal entities:

- IP.
- SOURCE.
- THREAT_TYPE.
- HISTORY.

The model establishes the main domain concepts: network addresses, intelligence providers, historical reputation observations, and threat classifications.

The final architecture extends these concepts with an import registry and a separate relationship between historical assessments and threat definitions.

### Preliminary Relation

The following under-normalized relation is reconstructed to demonstrate the transformation of the conceptual model into the final relational schema.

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

Each row represents a historical assessment associated with a threat category.

This representation combines several independently existing entities within one relation, introducing repeated IP information, source definitions, import metadata, assessment values, and threat descriptions.

The normalization process separates these entities according to their functional dependencies.

### Final Database Entities

| Relation | Purpose |
|---|---|
| `ip` | Registry of unique IP addresses |
| `source` | Dictionary of intelligence providers |
| `threat_type` | Dictionary of threat classifications |
| `import_run` | Registry of collection and enrichment operations |
| `history` | Historical reputation assessments |
| `history_threat` | Association between assessments and threat classifications |

The threat classification relations provide structural support for categorization. The currently implemented ingestion workflow concentrates on IP collection and reputation assessment.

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

### Relationship Cardinalities

| Parent | Child | Child Participation | Parent Participation |
|---|---|---|---|
| `ip` | `history` | Exactly one IP | Zero or more assessments |
| `source` | `history` | Exactly one source | Zero or more assessments |
| `source` | `import_run` | Zero or one source | Zero or more runs |
| `import_run` | `history` | Zero or one run | Zero or more assessments |
| `history` | `history_threat` | Exactly one assessment | Zero or more associations |
| `threat_type` | `history_threat` | Exactly one threat type | Zero or more associations |

The cardinalities reflect the implemented SQL schema, including nullable foreign keys.

The `history_threat` relation represents a many-to-many relationship between historical assessments and threat classifications.

Both of its attributes are non-nullable because they constitute a composite primary key.

## 1.5. Textual Data Constraints

The following constraints translate domain requirements into database and application integrity rules.

| ID | Constraint | Enforcement |
|---|---|---|
| DC01 | Every entity record has a unique identifier. | Primary key |
| DC02 | Each IP address appears only once in the address registry. | UNIQUE, NOT NULL |
| DC03 | Source names are unique and non-null. | UNIQUE, NOT NULL |
| DC04 | Threat-type names are unique and non-null. | UNIQUE, NOT NULL |
| DC05 | Every historical assessment references an existing IP address. | Non-null foreign key |
| DC06 | Every historical assessment references an existing source. | Non-null foreign key |
| DC07 | An assessment may reference an import operation. | Nullable foreign key |
| DC08 | An executed import identifies its intelligence provider. | Service logic |
| DC09 | A known reputation score belongs to the interval [0, 100]. | CHECK |
| DC10 | A known abuse report count should be nonnegative. | Domain rule |
| DC11 | A known imported-record count is nonnegative. | CHECK |
| DC12 | An operation status belongs to the permitted status set. | CHECK, NOT NULL |
| DC13 | An operation's completion time should not precede its start time. | Domain rule |
| DC14 | Each history-to-threat association is unique. | Composite primary key |
| DC15 | A run-linked assessment should identify the same source as its import. | Service logic |
| DC16 | The operation count corresponds to committed results. | Service and transaction logic |
| DC17 | Historical assessments are preserved during ordinary ingestion. | Append-oriented persistence |

### Integrity Enforcement

PostgreSQL enforces structural and referential integrity through the constraints defined in the DDL.

CHECK constraints on nullable attributes apply when a known value is supplied. Consequently, `risk` and `records_imported` may contain NULL.

The application supplies a source when creating an import operation, although `import_run.source_id` is nullable in the schema.

The nonnegative report-count rule, timestamp ordering, and source agreement between linked records are not independently enforced by SQL constraints.

The PostgreSQL `INET` type supports native IPv4 and IPv6 representation. Python validation restricts normal application input to host addresses.

Foreign keys use PostgreSQL's default `NO ACTION` referential behavior.

## 1.6. Formalization of Constraints

### Notation

| Symbol | Meaning |
|---|---|
| I | IP identifier |
| A | IP address |
| S | Source identifier |
| N | Source name |
| T | Threat-type identifier |
| K | Threat-type name |
| D | Threat description |
| R | Import-run identifier |
| H | Historical assessment identifier |

A functional dependency X → Y means that two tuples agreeing on X must also agree on Y.

### Functional Dependencies and Candidate Keys

| Relation | Functional Dependencies | Candidate Keys |
|---|---|---|
| `ip(I,A)` | I → A; A → I | {I}, {A} |
| `source(S,N)` | S → N; N → S | {S}, {N} |
| `threat_type(T,K,D)` | T → K,D; K → T,D | {T}, {K} |
| `import_run` | R → source_id, started_at, finished_at, records_imported, status | {R} |
| `history` | H → ip_id, source_id, import_id, risk, reports, checked_at | {H} |
| `history_threat(H,T)` | No established nontrivial FD | {H,T} |

The natural identifiers in `ip`, `source`, and `threat_type` constitute alternative candidate keys because they are unique and non-null.

In `history`, the generated history identifier distinguishes individual assessments. Neither an IP identifier nor a timestamp independently determines an assessment.

Identical risk scores and report counts may occur in separate assessments. Such records represent distinct observation events and are therefore preserved.

### Conditional Semantic Dependency

The intended source-agreement rule for assessments associated with import operations is:

`history.source_id = import_run.source_id`

whenever:

`history.import_id = import_run.id`

Assuming a known import source and consistent source references, the following dependency holds within the run-linked subset of `history`:

import_id → source_id

This dependency is conditional because `import_id` is nullable and source agreement is maintained by the ingestion logic rather than by a composite database constraint.

Its effect on normalization is examined in Section 1.7.

### Inclusion Dependencies

The foreign keys establish the following inclusion dependencies:

- history[ip_id] ⊆ ip[id]
- history[source_id] ⊆ source[id]
- history[import_id] ⊆ import_run[id]
- import_run[source_id] ⊆ source[id]
- history_threat[history_id] ⊆ history[id]
- history_threat[threat_id] ⊆ threat_type[id]

For nullable foreign keys, the inclusion condition applies to non-null values.

These dependencies formalize the referential relationships between independently stored entities.

### Multivalued Dependencies

A multivalued dependency X ↠ Y expresses the independence of the set of Y values from the remaining attributes for a fixed value of X.

Consider the preliminary observation-tag relation:

R(H, O, C)

where:

- H is the historical assessment identifier.
- O contains observation attributes, including IP information, source information, reputation metrics, and import metadata.
- C contains threat classification attributes.

The functional dependency

H → O

implies the multivalued dependency

H ↠ O.

By the complementation rule:

H ↠ C.

This describes the association of one historical assessment with a set of threat classifications.

In the preliminary relation, these multivalued dependencies are nontrivial because the relation also contains the remaining attribute group.

After decomposition, the classification association is represented by:

history_threat(H,T)

Within this binary relation:

H ↠ T

is trivial because H and T together constitute the complete relation.

There is no additional independent multivalued fact requiring further decomposition.

### Domain and Semantic Constraints

For known numerical values:

- 0 ≤ risk ≤ 100
- records_imported ≥ 0
- reports ≥ 0

Permitted operation statuses:

status ∈ {running, success, failed}

The intended temporal constraint is:

finished_at ≥ started_at

whenever the completion timestamp exists.

The risk range, imported-record count, and permitted status set are enforced by SQL. The remaining conditions are domain rules.

The relationship between operation counts and committed results is an aggregate consistency rule rather than an ordinary functional dependency.

## 1.7. Normalization

The normalization derivation uses the reconstructed preliminary relation introduced in Section 1.4.

### First Normal Form — 1NF

A conceptual observation may contain several threat classifications.

To obtain an atomic relational representation, the classification list is transformed into separate observation-to-threat assignments.

The resulting preliminary relation contains one row for each association between a historical assessment and a threat category.

Its composite primary key is:

(history_id, threat_id)

Under the intended uniqueness of threat names, `(history_id, threat_name)` is also a conceptual candidate key.

The resulting atomic representation satisfies 1NF but contains partial and transitive dependencies.

### Second Normal Form — 2NF

Second Normal Form requires each non-prime attribute to be fully functionally dependent on every candidate key.

The preliminary relation contains partial dependencies:

history_id → observation attributes

threat_id → threat_name, threat_description

These dependencies demonstrate that observation attributes and threat definitions depend on separate components of the composite key.

The relation is decomposed into:

- ObservationWide(history_id, observation_attributes)
- threat_type(threat_id, threat_name, threat_description)
- history_threat(history_id, threat_id)

This decomposition eliminates repeated observation values and threat descriptions.

It also permits historical assessments and threat definitions to exist independently of classification associations.

### Third Normal Form — 3NF

Third Normal Form requires that, for every nontrivial functional dependency X → A, either X is a superkey or A is a prime attribute.

The intermediate observation relation contains transitive dependencies, including:

history_id → ip_id → ip_address

history_id → observation_source_id → observation_source_name

history_id → import_id → import_metadata

import_id → import_source_id → import_source_name

These dependencies are addressed by separating IP addresses, intelligence providers, and import metadata into independent relations.

The resulting schema consists of:

- ip(id, ip)
- source(id, source)
- threat_type(id, type, description)
- import_run(id, source_id, started_at, finished_at, records_imported, status)
- history(id, ip_id, source_id, import_id, risk, reports, checked_at)
- history_threat(history_id, threat_id)

The decomposition eliminates repeated descriptions of independently existing entities and allows their attributes to be maintained separately.

### Lossless Decomposition

For a binary decomposition of relation R into R₁ and R₂, the decomposition is lossless with respect to the relevant functional dependencies if:

(R₁ ∩ R₂) → R₁

or

(R₁ ∩ R₂) → R₂.

The principal decomposition steps satisfy this condition under the dependencies of the fully populated preliminary relation.

| Extracted Relation | Shared Determinant |
|---|---|
| `ip` | ip_id |
| `source` | source identifier in the corresponding role |
| `import_run` | import_id |
| `history` | history_id |
| `threat_type` | threat_id |

Each shared determinant uniquely identifies the extracted entity.

The principal key-based dependencies are preserved within their corresponding relations.

This proof concerns the populated preliminary relation. In the implemented SQL schema, optional relationships and independently existing entities are represented through nullable references and, where appropriate, outer joins.

### Boyce-Codd Normal Form — BCNF

BCNF requires every determinant of a nontrivial functional dependency to be a superkey.

Considering the identified key-based dependencies, the classical relational counterparts of all six relations satisfy BCNF.

The run-linked subset of `history` additionally contains the conditional semantic dependency:

import_id → source_id

An import operation can contain multiple historical assessments. Therefore, `import_id` is not a superkey of this subset, and `source_id` is not a prime attribute.

Under the intended source-agreement dependency, the run-linked subset does not satisfy 3NF or BCNF.

The direct source reference is retained because an assessment can structurally exist independently of an import operation.

The resulting conditional redundancy represents a trade-off between normalization and optional import membership. Alternative designs are discussed in Section 3.2.

### Normalization Summary

| Relation | 1NF | 2NF | 3NF / BCNF |
|---|---|---|---|
| `ip` | Yes | Yes | Yes |
| `source` | Yes | Yes | Yes |
| `threat_type` | Yes | Yes | Yes |
| `import_run` | Yes | Yes | Yes |
| `history` | Yes | Yes | Under key-based FDs; conditional source redundancy remains |
| `history_threat` | Yes | Yes | Yes |

The decomposition removes the principal insertion, update, and deletion anomalies associated with combining independent entities in a single relation.

## 1.8. Analysis of an Under-Normalized Schema

Consider the following hypothetical relation:

RawCheckTag(history_id, threat_id, ip_address, source_name, risk, threat_name, threat_description)

Its composite primary key is:

(history_id, threat_id)

Example data:

| History ID | Threat ID | IP Address | Risk | Threat Name |
|---|---|---|---:|---|
| 501 | 10 | 192.0.2.10 | 80 | Scanning |
| 501 | 20 | 192.0.2.10 | 80 | Brute force |

These rows represent one historical assessment associated with two threat categories.

### Update Anomaly

Suppose assessment 501 requires a correction of its reputation score from 80 to 60.

Both rows must be updated. Updating only one produces contradictory information:

| History ID | Threat ID | Risk |
|---|---|---:|
| 501 | 10 | 60 |
| 501 | 20 | 80 |

The resulting state violates:

history_id → risk

### Insertion Anomaly

A historical assessment without an assigned threat category cannot be inserted because `threat_id` constitutes part of the primary key.

The existence of an assessment becomes incorrectly dependent on its classification.

### Deletion Anomaly

Deleting the last classification associated with an assessment also removes the assessment itself.

Removing a category assignment should not eliminate independently existing reputation information.

### Normalized Solution

The implemented schema separates observations, threat definitions, and classification associations.

**history**

| History ID | IP ID | Risk |
|---|---|---:|
| 501 | 1 | 80 |

**threat_type**

| Threat ID | Threat Name |
|---|---|
| 10 | Scanning |
| 20 | Brute force |

**history_threat**

| History ID | Threat ID |
|---|---|
| 501 | 10 |
| 501 | 20 |

The reputation score is stored once, assessments can exist without classifications, and deleting a classification association does not remove its corresponding assessment.

This decomposition eliminates all three demonstrated anomalies.

## 1.9. SQL DDL

The implemented database schema is defined in `database/schema.sql`.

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
| INT | Entity identifiers and numerical reputation metrics |
| INET | Native IPv4 and IPv6 representation |
| VARCHAR | Source names, threat names, and operation statuses |
| TEXT | Threat descriptions |
| TIMESTAMPTZ | Operation and assessment timestamps |

Generated integer identity columns provide uniform surrogate keys. Unique constraints preserve the uniqueness of meaningful domain identifiers.

PostgreSQL automatically creates supporting indexes for primary key and unique constraints.

The schema is initialized through the PostgreSQL Docker container initialization mechanism.

## 1.10. SQL DML

The following representative SQL operations originate from `src/db.py`.

The `%s` placeholders represent parameters supplied through Psycopg. Parameterized execution separates SQL statements from their input values.

The query set demonstrates basic data operations and advanced relational analytics.

### Q1 — Insert a New IP Address

**Requirements:** FR01, FR02, FR03.  
**User:** Collection operator.  
**Purpose:** Accumulate unique addresses.

```sql
INSERT INTO ip (ip)
VALUES (%s)
ON CONFLICT (ip) DO NOTHING;
```

The unique IP constraint and conflict-handling clause prevent duplicate registry entries during repeated imports.

### Q2 — Create an Import Operation

**Requirement:** FR09.  
**User:** Collection operator.  
**Purpose:** Register a new collection or enrichment operation.

```sql
INSERT INTO import_run (source_id, status)
VALUES (%s, %s)
RETURNING id;
```

The initial status is `running`. The generated identifier is returned for subsequent operation tracking.

### Q3 — Update Import Results

**Requirement:** FR09.  
**User:** Operator monitoring imports.  
**Purpose:** Record an operation's completion and result.

```sql
UPDATE import_run
SET status = %s,
    records_imported = %s,
    finished_at = clock_timestamp()
WHERE id = %s;
```

The query updates the operation status, persisted-record count, and completion timestamp.

### Q4 — Insert a Reputation Assessment

**Requirements:** FR04, FR05.  
**User:** Cybersecurity analyst.  
**Purpose:** Preserve historical reputation information.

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

Each assessment creates an independent historical record. Its timestamp is supplied by the database default.

### Q5 — Retrieve an IP Identifier

**Requirement:** FR07.  
**User:** Cybersecurity analyst.  
**Purpose:** Resolve an address to its internal identifier.

```sql
SELECT id
FROM ip
WHERE ip = %s;
```

The unique address constraint guarantees at most one matching registry record.

### Q6 — Retrieve a Source Identifier

**Requirements:** FR01, FR04, FR09.  
**User:** Collection operator.  
**Purpose:** Identify the canonical intelligence provider.

```sql
SELECT id
FROM source
WHERE source = %s;
```

The retrieved identifier connects operation and assessment records to the source dictionary.

### Q7 — Reset Collected Records

**Requirement:** FR12.  
**User:** Database operator.  
**Purpose:** Clear collected data while preserving reference entities.

```sql
TRUNCATE TABLE
    history_threat,
    history,
    import_run,
    ip
RESTART IDENTITY;
```

All relevant dependent and parent tables are included in one statement. Their associated identity sequences are restarted, while `source` and `threat_type` remain unchanged.

This operation implements the deletion scenario through PostgreSQL's transactional `TRUNCATE` rather than row-level `DELETE`.

### Q8 — Retrieve Historical Reputation Information

**Requirements:** FR05, FR07.  
**User:** Cybersecurity analyst.  
**Purpose:** Examine the historical assessments of a selected address.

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

The JOIN provides readable source information without duplicating provider names within historical records.

Results are ordered by assessment timestamp.

### Q9 — Prioritize Addresses for Enrichment

**Requirement:** FR04.  
**User:** Enrichment operator.  
**Purpose:** Prioritize unchecked and comparatively old assessments.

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

The LEFT JOIN preserves addresses without historical records. `MAX()` identifies the latest assessment timestamp for each address.

`NULLS FIRST` prioritizes unchecked addresses, while ascending timestamp order prioritizes previously checked addresses with the oldest latest assessment.

This provides a database-driven enrichment strategy.

### Q10 — Calculate Reputation Category Distribution

**Requirements:** FR06, FR10, FR11.  
**User:** Security analyst.  
**Purpose:** Determine the distribution of current stored reputation categories.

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

`DISTINCT ON` selects one latest assessment for each IP address. Ordering by timestamp and history identifier provides deterministic selection.

Conditional aggregation calculates all reputation categories within one SQL statement.

### Q11 — Construct a Reputation Score Histogram

**Requirement:** FR11.  
**User:** Security researcher.  
**Purpose:** Analyze the distribution of latest reputation scores.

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

The query uses Common Table Expressions, numerical bucketing, aggregation, and generated value series.

`WIDTH_BUCKET` divides the scores into ten intervals. `LEAST` places a score of exactly 100 into the final interval.

The generated bucket series and LEFT JOIN preserve empty intervals, allowing PostgreSQL to return a complete histogram.

### Q12 — Analyze Import Activity by Date and Source

**Requirements:** FR09, FR11.  
**User:** Collection operator.  
**Purpose:** Compare successful data processing activity across providers and dates.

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

The generated date series and CROSS JOIN establish all date-source combinations.

Successful operation counts are aggregated and joined to this structure, preserving dates without activity.

DShield counts newly inserted addresses, while AbuseIPDB counts persisted reputation assessments. These values describe different types of database activity.

### Q13 — Retrieve and Filter Stored IP Addresses

**Requirements:** FR06, FR08.  
**User:** Cybersecurity analyst.  
**Purpose:** Browse stored addresses according to their latest reputation category.

The application constructs a base query and adds predefined filtering conditions. The following example demonstrates the implemented high-risk filtering branch:

```sql
SELECT
    ip.id,
    ip.ip,
    latest.risk,
    latest.checked_at
FROM ip
LEFT JOIN (
    SELECT DISTINCT ON (ip_id)
        ip_id,
        risk,
        checked_at
    FROM history
    ORDER BY ip_id, checked_at DESC, id DESC
) AS latest
    ON ip.id = latest.ip_id
WHERE latest.risk >= 75
ORDER BY ip.id ASC
LIMIT %s
OFFSET %s;
```

Other predefined branches support low-risk, medium-risk, and unchecked addresses.

Pagination is performed directly within PostgreSQL.

### Additional Analytical Operations

The database layer also implements:

- Dashboard totals.
- Daily reputation check activity.
- Ranking of addresses by their latest report count.
- Retrieval of import operation history.

Daily check activity counts historical assessment records. Top-reported analysis uses the latest available report count rather than summing successive provider totals, thereby avoiding the interpretation of overlapping historical report counts as independent events.

AbuseIPDB is the current reputation assessment provider. The source-aware schema supports the independent preservation of assessments from additional providers.

## 1.11. Transactions

Transaction management ensures consistency between collected records and their corresponding operation metadata.

### DShield Collection

The operation uses the following transaction boundaries:

| Stage | Database Operation |
|---|---|
| Initialization | Initialize source definitions and commit |
| Registration | Create a `running` import record and commit |
| Persistence | Insert unique addresses and update the operation to `success` |
| Completion | Commit collected records and successful operation metadata |

If a handled error occurs during persistence, the transaction is rolled back. The import record is subsequently updated to `failed` with a persisted-record count of zero in a separate transaction.

Registering the operation before collection preserves information about attempted imports. Grouping inserted records and successful operation metadata prevents inconsistent partial persistence.

### AbuseIPDB Enrichment

The service verifies API key availability and selects addresses before registering an operation.

After source initialization and operation registration, the service retrieves reputation information and inserts historical assessments.

All assessments belonging to the batch and the corresponding successful operation update are committed together.

For example, if four external checks succeed and the fifth fails:

- The uncommitted assessments are rolled back.
- The operation is marked as failed.
- Its persisted-record count becomes zero.

This establishes an all-or-nothing persistence policy.

External requests and consumed API quota are outside the PostgreSQL transaction boundary and cannot be rolled back.

### Justification of Transaction Boundaries

The architecture separates operation registration from batch persistence.

A single transaction covering both registration and collected data would remove the operation record during rollback. Separate registration preserves operational traceability.

The main persistence transaction ensures that successful operation metadata corresponds to committed data.

Unexpected process termination can leave an already registered operation in the `running` state. This represents an interrupted operation rather than a successfully completed batch.

### Database Reset

The reset operation clears the relevant relations through one transactional `TRUNCATE` statement.

The service commits successful execution or performs rollback on a database error.

Explicit user confirmation reduces the possibility of accidental execution.

### Concurrency Control

ThreatScope coordinates potentially conflicting API operations through a shared PostgreSQL session-level advisory lock.

Lock acquisition:

```sql
SELECT pg_try_advisory_lock(1001);
```

Lock release:

```sql
SELECT pg_advisory_unlock(1001);
```

DShield collection, AbuseIPDB enrichment, and database reset use the same lock identifier.

| Requested Operation | Behavior During an Existing Mutation |
|---|---|
| DShield collection | Rejected with HTTP 409 |
| AbuseIPDB enrichment | Rejected with HTTP 409 |
| Database reset | Rejected with HTTP 409 |
| Read-only request | Does not acquire the advisory lock |

The session-level mechanism preserves the lock across intermediate transaction commits.

A transaction-level advisory lock would be released at a transaction boundary and would therefore require restructuring the current service operations.

The API releases the lock within a `finally` block after rolling back any remaining open transaction.

The coordination mechanism applies to API paths following the shared locking protocol. Independent SQL clients and the command-line entry point are outside this convention.

### Isolation and Timestamp Semantics

The application uses PostgreSQL's default Read Committed isolation under standard database configuration.

Each SQL statement observes its own committed snapshot. Consequently, dashboard statistics retrieved through multiple statements may reflect successive committed database states.

Historical timestamps use:

```sql
CURRENT_TIMESTAMP
```

Operation completion timestamps use:

```sql
clock_timestamp()
```

`CURRENT_TIMESTAMP` represents the transaction start time, whereas `clock_timestamp()` returns the current time at evaluation.

Several assessments inserted within one transaction can therefore share a timestamp.

Latest-per-IP queries use the history identifier as an additional deterministic ordering criterion. Detailed history retrieval orders by timestamp alone.

### Verification Scope

The repository includes exploratory SQL scripts and a manual commit-and-rollback demonstration.

The transaction analysis in this report is based on the implemented service logic and PostgreSQL transaction semantics.

## 1.12. User Interface

ThreatScope provides a browser-based interface connected to PostgreSQL through a FastAPI backend.

| Section | Functionality |
|---|---|
| Dashboard | Database totals and high-risk address statistics |
| Analytics | Reputation distributions, histograms, activity charts, and top-reported addresses |
| IP Intelligence | Address lookup, pagination, filtering, and historical assessment visualization |
| Import History | Operation statuses, sources, timestamps, and persisted-record counts |
| Database Management | Confirmed database reset |
| Integration Settings | AbuseIPDB API key configuration and removal |

The frontend uses HTML, CSS, JavaScript, and Chart.js.

PostgreSQL performs persistent data management and analytical processing, while the frontend presents query results and provides interaction with the application.

The interface demonstrates the practical integration of relational database operations within a functional Threat Intelligence platform.

---

# 2. AI Usage Appendix

## 2.1. Representative Fragments of Work with the Primary AI Model

**Primary AI assistant:** OpenAI ChatGPT (GPT-6.2)

During the development of ThreatScope, AI was used as a technical learning and consultation tool. The interaction focused on understanding database concepts, exploring SQL mechanisms, and evaluating independently developed solutions.

The following fragments summarize technical discussions from different stages of project development. They are condensed English paraphrases rather than verbatim transcripts.

### Fragment 1 — Composite Primary Keys and Many-to-Many Relationships

**Development stage:** Conceptual database design, October 23, 2026.

**User prompt:**

How does a composite primary key work, and how can it be used to represent a many-to-many relationship between two entities?

**AI response:**

A composite primary key consists of two or more attributes whose combined values uniquely identify a record.

In a junction table, two foreign keys can jointly constitute a primary key:

```sql
PRIMARY KEY (entity_a_id, entity_b_id)
```

Each identifier may appear in multiple records, but the same combination cannot occur twice. This allows a many-to-many relationship to be represented without duplicating the corresponding entities.

**User follow-up (paraphrased design application):**

The relationship between historical assessments and threat types can therefore be represented through a separate association table containing their identifiers.

**Comment:**

The objective was to understand how relational databases represent many-to-many relationships. The explanation helped establish the structure of `history_threat`. The key distinction was that uniqueness applies to the combination of attributes rather than to each attribute individually. The relationship itself was determined from the project domain.

### Fragment 2 — Python Interaction with PostgreSQL

**Development stage:** Database access layer, November 13, 2026.

**User prompt (paraphrased):**

After studying the Psycopg documentation, I want to understand how database connections, cursors, query execution, and result retrieval work.

**AI response (summary):**

A database connection represents a session with PostgreSQL. A cursor provides an interface for executing SQL statements and retrieving their results.

The main operations are:

- `execute()` sends a SQL statement to the database.
- `fetchone()` retrieves the next available result row.
- `fetchall()` retrieves all remaining result rows.
- SQL parameters can be supplied separately from the query string.

These mechanisms allow Python functions to interact with PostgreSQL while keeping SQL execution and application logic separate.

**User follow-up (development direction):**

Apply these mechanisms to database connection management and the registration of import operations.

**Comment:**

The objective was to understand the database driver's interface before implementing the database access layer. The AI provided technical explanations that supplemented the official documentation. The project-specific functions and database operations were developed and evaluated separately.

### Fragment 3 — Selecting the Latest Assessment for Each IP Address

**Development stage:** Analytical SQL development, November 21, 2026.

**User prompt (paraphrased):**

How can PostgreSQL select the latest record for each entity when the database contains multiple historical records associated with the same identifier?

**AI response:**

PostgreSQL provides the `DISTINCT ON` construction, which selects the first record for each distinct value according to a specified ordering.

For example:

```sql
SELECT DISTINCT ON (entity_id)
    entity_id,
    value,
    created_at
FROM observations
ORDER BY entity_id, created_at DESC;
```

Ordering records by timestamp in descending order ensures that the latest record is selected for each entity.

The resulting dataset can subsequently be used in another query for filtering or aggregation.

**User follow-up (development action):**

The user implemented a query using this approach to calculate the number of high-risk IP addresses and submitted it for verification.

The AI identified a syntax error caused by a semicolon placed inside a subquery.

**Comment:**

The hypothesis was that current reputation could be calculated from historical assessments without storing a separate current-risk attribute. The explanation introduced a suitable PostgreSQL mechanism, while the subsequent verification helped identify a syntax error in the independently constructed query.

This interaction illustrates the use of AI for learning SQL techniques and reviewing their application.

### Fragment 4 — Evaluating the Preservation of Identical Assessments

**Development stage:** Evaluation of the historical data model.

**User prompt:**

Only one identical assessment should be stored because this would save storage space without affecting the analytical results.

**AI response:**

Identical numerical values do not necessarily represent identical observation events.

Consider five consecutive reputation assessments:

90, 90, 90, 90, 20.

The arithmetic mean of all observations is:

(90 + 90 + 90 + 90 + 20) / 5 = 76.

If repeated values are removed, the arithmetic mean becomes:

(90 + 20) / 2 = 55.

Removing identical observations can therefore affect statistical results and eliminate information about assessment frequency and timing.

**User follow-up (subsequent decision):**

The implemented project should remain unchanged, while the alternative approach and its analytical consequences should be considered in the report.

**Comment:**

The hypothesis was that identical consecutive assessments could be removed without losing analytically relevant information.

The numerical example demonstrated that this assumption does not generally hold for observation-based statistics. A change-only representation could still be useful, but it would require additional temporal or frequency information.

The existing append-oriented historical model was retained.

### Summary

These interactions demonstrate the use of AI for studying relational database concepts, understanding database drivers, exploring SQL mechanisms, reviewing independently developed queries, and evaluating architectural assumptions.

AI-generated explanations served as a source of technical information and feedback rather than a substitute for evaluating the project's requirements and making engineering decisions.


## 2.2. Independent Verification by a Second Model

The ThreatScope database design was submitted to a second AI model for independent critical evaluation.

**Reviewing model:** Claude Sonnet 5.5

**Review date:** 03.12.2026

**Review scope:** Relational database design, functional dependencies, normalization, integrity constraints, SQL queries, transaction management, concurrency control, and performance.

The following review preserves the independent reviewer's findings. Section numbering and formatting have been adapted to the structure of this report.

### 2.2.1. Missing Secondary Indexes

**Problem:** The `history` relation has no index on `ip_id`, because PostgreSQL does not automatically index referencing foreign-key columns. Additional indexes are also absent on `import_id`, `source_id`, `history_threat(threat_id)`, and `import_run(source_id, finished_at)`.

NFR04 defers indexing considerations, although existing queries already depend on these attributes.

**Affected queries:**

- Q8: sequential scanning of history during IP-specific lookups.
- Q9, Q10, Q11, Q13: processing and sorting or grouping historical records.
- Q12: filtering import operations by status and completion time.

**Proposed alternative:**

```sql
CREATE INDEX ON history (
    ip_id,
    checked_at DESC,
    id DESC
) INCLUDE (risk, reports);

CREATE INDEX ON import_run (
    source_id,
    finished_at
) WHERE status = 'success';

CREATE INDEX ON history_threat (threat_id);
```

The first index also supports the latest-per-IP selection and the LATERAL approach proposed in Section 2.2.2.

### 2.2.2. Scalability of Latest-per-IP Queries

**Problem:** Q13 materializes `DISTINCT ON` over the history relation before applying pagination. Deep OFFSET pagination becomes increasingly expensive, while Q9 performs a LEFT JOIN and aggregation to retrieve a limited batch of addresses.

**Affected queries:** Q9, Q10, Q11, Q13, and associated count queries.

**Proposed alternatives:**

- Use `LEFT JOIN LATERAL` to retrieve the latest assessment for an individual IP.
- Use keyset pagination instead of OFFSET-based pagination.
- Prioritize unchecked addresses through `NOT EXISTS`, followed by addresses with the oldest assessments.
- Introduce a materialized view or a trigger-maintained `ip.last_history_id` attribute.

The reviewer suggests that maintaining a reference to the latest assessment could provide an efficient alternative to repeated latest-record calculations described in Section 3.1.

### 2.2.3. Source-Aware Schema and Source-Blind Queries

**Problem:** The schema stores `history.source_id`, allowing assessments from multiple providers. However, latest-record queries use `DISTINCT ON (ip_id)` without distinguishing intelligence providers.

With additional reputation providers, the currently displayed assessment would depend on whichever provider supplied the most recent observation. Different providers may also use incompatible scoring methodologies.

Q9 presents a similar concern: a recent assessment from one provider could affect enrichment priority for another provider.

**Affected queries:** Q9, Q10, Q11, Q13, and top-reported address analysis.

**Proposed alternatives:**

```sql
DISTINCT ON (ip_id, source_id)
```

Alternatively, the intelligence source could be supplied as a query parameter.

For enrichment prioritization, the reviewer suggests source-specific aggregation:

```sql
MAX(checked_at) FILTER (
    WHERE source_id = :source_id
)
```

### 2.2.4. Conditional Source Redundancy

**Problem:** For run-linked historical assessments, `history.source_id` duplicates `import_run.source_id`.

Section 3.2 identifies the potential inconsistency arising when an import source changes independently of its historical assessments. DC15 relies on service logic rather than an explicit relational constraint.

Additionally, `import_run.source_id` is nullable despite the intended requirement that executed imports identify their source.

**Affected sections:** 1.5, 1.7, 1.9, and 3.2.

**Proposed alternative:**

```sql
ALTER TABLE import_run
    ALTER COLUMN source_id SET NOT NULL,
    ADD UNIQUE (id, source_id);

ALTER TABLE history
    ADD FOREIGN KEY (import_id, source_id)
    REFERENCES import_run (id, source_id);
```

The default MATCH SIMPLE behavior permits standalone assessments whose `import_id` is NULL.

The reviewer argues that this modification would remove the conditional BCNF violation identified in Section 1.7.

### 2.2.5. Unenforced Domain Constraints

**Problem:** Several intended domain constraints are not directly enforced by the DDL:

- Nonnegative abuse report counts.
- Completion timestamps occurring no earlier than start timestamps.
- Consistency between operation status and completion information.
- Host-only IP addresses rather than network ranges.
- Uniqueness of an IP assessment within a particular import operation.

**Affected sections:** 1.5 and 1.9.

**Proposed alternatives:**

For `history`:

```sql
CHECK (reports >= 0)
```

For `import_run`:

```sql
CHECK (
    finished_at IS NULL
    OR finished_at >= started_at
)

CHECK (
    (status = 'running')
    = (finished_at IS NULL)
)

CHECK (
    status <> 'success'
    OR records_imported IS NOT NULL
)
```

For `ip`:

```sql
CHECK (
    masklen(ip) =
        CASE family(ip)
            WHEN 4 THEN 32
            ELSE 128
        END
)
```

For preventing repeated assessments within the same import:

```sql
CREATE UNIQUE INDEX ON history (
    import_id,
    ip_id
)
WHERE import_id IS NOT NULL;
```

### 2.2.6. Atomic Enrichment and External API Consumption

**Problem:** Database transactions are atomic, but external API requests are not transactional.

If the final request within a batch fails, previously obtained assessments are discarded during rollback even though the external requests may already have consumed provider quota.

Subsequent enrichment operations may select the same addresses again.

The reviewer considers the additional-state argument presented in Section 3.4 insufficient, since a `partial` status could be added to the permitted status set.

**Affected sections:** 1.11 and 3.4.

**Proposed alternative:** Commit each assessment independently or use smaller sub-batches. Maintain the number of committed assessments and introduce an appropriate partial-completion status.

### 2.2.7. Timestamp Semantics and Transaction Duration

**Problem:** The default `CURRENT_TIMESTAMP` represents transaction start time rather than the exact time of each individual assessment.

Since reputation requests and historical insertions occur sequentially within a batch, multiple assessments may receive identical timestamps despite being retrieved at different times.

The reviewer also identifies potential performance implications associated with long-running transactions and database cleanup.

Q8 orders results exclusively by `checked_at`, whereas other latest-record queries include the historical record identifier as a deterministic tie-breaker.

**Affected sections:** 1.9, Q8 in Section 1.10, and Section 1.11.

**Proposed alternatives:**

- Use `clock_timestamp()` as the default assessment timestamp.
- Retrieve external results before opening the main persistence transaction.
- Add a deterministic secondary ordering attribute:

```sql
ORDER BY h.checked_at DESC, h.id DESC
```

### 2.2.8. Operation Count Semantics

**Problem:** `records_imported` represents different types of persisted records depending on the provider.

For DShield, it represents newly inserted IP addresses. For AbuseIPDB, it represents historical assessments.

For AbuseIPDB, the count can also be derived from the history relation. For DShield, no direct per-IP import association exists, preventing independent reconstruction of the count.

Q12 presents these provider-specific values through the same result attribute.

**Affected sections:** 1.5, Q12 in Section 1.10, and Section 3.3.

**Proposed alternatives:**

- Introduce `ip.first_import_id`.
- Introduce the `ip_observation` relation discussed in Section 3.3.
- Derive operation counts through database views.
- Separate provider-specific count metrics.

### 2.2.9. Database Reset and Concurrency Control

**Problem:** The reset operation uses `TRUNCATE ... RESTART IDENTITY`, which acquires ACCESS EXCLUSIVE locks and removes the operation history.

Restarting identities may also allow previously assigned identifiers to be reused.

The reviewer considers the advisory lock identifier a magic number and observes that the mechanism coordinates only application paths following the locking convention.

As an alternative database-level invariant, the reviewer proposes:

```sql
CREATE UNIQUE INDEX ON import_run ((true))
WHERE status = 'running';
```

A recovery mechanism would then be required for operations left in the running state after an unexpected process termination.

The reviewer also identifies potential problems with session-level advisory locks if lock acquisition and release occur through different PostgreSQL sessions.

**Affected sections:** 1.3, Q7 in Section 1.10, Section 1.11, and Section 3.5.

**Proposed alternatives:**

- Preserve import records during reset or maintain a separate reset log.
- Remove `RESTART IDENTITY`.
- Introduce the proposed partial unique index.
- Implement heartbeat-based or startup-based recovery of interrupted operations.

### 2.2.10. Additional Observations

The reviewer identifies several additional considerations.

| Observation | Affected section |
|---|---|
| Reputation thresholds are repeated across SQL queries and application logic. | 1.2, Q10, Q13 |
| Histogram intervals do not coincide with the reputation category boundaries. | Q10, Q11 |
| Unknown reputation values appear in analytics but cannot be selected through the IP category filter. | 1.2, Q10, Q13 |
| Threat classification relations are not populated by the current ingestion workflow. | 1.4, 3.7 |
| The preliminary relation used for normalization is a reconstructed example rather than an original historical schema. | 1.4, 1.7 |
| The multivalued dependency argument is considered circular because the MVD follows from an existing functional dependency. | 1.6 |
| Import activity aggregation depends on the PostgreSQL session timezone. | Q12 |
| Import records with NULL source identifiers are excluded from source-based activity results. | Q12 |

The reviewer proposes centralizing reputation thresholds within a database view or function, explicitly defining timezone handling, and reconsidering the unused threat classification relations.

### Review Scope

The dashboard statistics, daily reputation check activity, and top-reported queries were described in the reviewed report but were not supplied as complete SQL statements. Therefore, these queries were not independently reviewed in detail.

The review identified ten groups of potential weaknesses, architectural disagreements, and optimization opportunities.

The team's assessment of these findings is presented in Section 2.3.

## 2.3. Team Comment on AI Usage

### Useful AI Contributions

Throughout the development of ThreatScope, I used AI primarily to understand database mechanisms, explore SQL techniques, verify queries, and evaluate architectural alternatives.

The independent review provided several valuable recommendations:

- Introducing secondary indexes to improve historical data retrieval and analytical query performance.
- Strengthening integrity constraints for report counts, timestamps, and operation statuses.
- Improving timestamp accuracy through `clock_timestamp()` and deterministic ordering.
- Introducing source-specific analytical queries when additional reputation providers are integrated.

These recommendations helped identify opportunities for further development and evaluate the scalability of the existing architecture.

### Critical Evaluation of AI Recommendations

I disagreed with several conclusions presented by the independent reviewer.

- **Normalization:** A composite foreign key would enforce source consistency but would not eliminate the functional dependency `import_id → source_id`. Therefore, it would improve integrity without resolving the conditional BCNF violation.
- **Concurrency control:** A partial unique index on running operations is not a complete replacement for session-level advisory locks, particularly when coordinating database reset operations.
- **Analytical design:** Histogram intervals do not need to coincide with reputation category boundaries because these visualizations serve different analytical purposes.
- **Multivalued dependencies:** Deriving a multivalued dependency from a functional dependency is a valid application of formal inference rules, rather than circular reasoning.

The review also underestimated the complexity of introducing partially successful enrichment operations, which would require changes to transaction boundaries, operation accounting, and recovery logic.

### Changes Following the Review

Following the review, I evaluated the identified integrity and performance concerns and clarified the distinction between existing architectural limitations and potential scalability improvements.

No modifications were made to the database schema or application implementation. The recommendations concerning indexing, additional constraints, and timestamp accuracy were retained as potential improvements.

### Retained Design Decisions

I decided to preserve the following architectural decisions:

| Design decision | Reason for retention |
|---|---|
| Append-oriented historical assessments | Preserves individual observations and supports historical analysis. |
| Derived current reputation | Avoids maintaining redundant cached reputation values. |
| Atomic batch persistence | Maintains clear transaction semantics and consistency between operation metadata and committed records. |
| Session-level advisory locks | Coordinates conflicting API operations across multiple transaction boundaries. |
| Unique IP registry | Supports the primary collection and enrichment workflow without introducing additional feed-observation relations. |

Overall, AI served as a tool for technical learning, verification, and critical evaluation. I assessed its recommendations against the functional requirements of ThreatScope and retained responsibility for the final architectural decisions.

# 3. Controversial Design Decisions

Database architecture involves selecting representations and operational strategies according to domain requirements.

The following decisions present the implemented approaches, their alternatives, and the corresponding engineering trade-offs.

## 3.1. Historical Assessments and Derived Current Reputation

**Implemented approach:** Store each reputation assessment independently and derive current reputation from the latest historical record.

**Alternative:** Store only the current reputation score in `ip`, or maintain a separate cached current score alongside historical records.

**Justification:** Historical preservation supports the central analytical objective of ThreatScope. Deriving current reputation avoids duplicating assessment values and eliminates the need to synchronize a separate cached score with historical information.

**Trade-off:** Latest-per-IP queries require additional processing as history grows. A cached score could improve retrieval performance but would introduce an additional transactional consistency requirement.

## 3.2. Direct Source Reference and Optional Import Membership

**Implemented approach:** Maintain a mandatory `source_id` and an optional `import_id` in `history`.

**Alternative:** Require every assessment to belong to an import and derive its source exclusively through `import_run`.

**Justification:** Direct source identification allows assessments to retain their provider independently of import membership. It also simplifies historical retrieval.

**Trade-off:** Run-linked assessments contain conditional source redundancy.

For example, changing the source of import 15 would not automatically update historical assessments referencing that import.

A composite foreign key could enforce source agreement, while removing the direct source reference would eliminate redundancy but require mandatory import membership or another representation of standalone assessments.

The implemented design retains optional import membership and maintains source agreement through the ingestion logic.

## 3.3. Unique Address Registry Versus Feed Observation History

**Implemented approach:** Accumulate unique DShield addresses for subsequent reputation enrichment.

**Alternative:** Introduce an additional observation relation:

ip_observation(ip_id, import_id)

**Justification:** The implemented registry establishes a stable collection of addresses without duplicating entity records. It directly supports the primary enrichment and reputation-analysis workflow.

**Trade-off:** The registry cannot identify every DShield import in which a particular address appeared.

A separate observation relation would support feed-frequency analysis and more detailed provenance. This represents an extension of the current analytical scope.

## 3.4. Atomic Batch Persistence

**Implemented approach:** Commit all reputation assessments belonging to an enrichment batch together with successful operation metadata.

**Alternative:** Commit each assessment independently and support partially successful operations.

**Justification:** Batch persistence provides clear transaction semantics and a direct relationship between operation status and committed results.

**Trade-off:** A failure near the end of a batch rolls back previously prepared assessments. Individual commits could preserve partial results but would require additional operation states and progress-accounting mechanisms.

The selected approach prioritizes atomicity and straightforward operation accounting.

## 3.5. Global Session-Level Advisory Lock

**Implemented approach:** Coordinate conflicting API mutations using one shared PostgreSQL session-level lock.

**Alternatives:** Frontend synchronization, process-local locks, transaction-level advisory locks, and finer-grained database coordination.

**Justification:** Database-level coordination operates across independent API clients. Session-level locking is compatible with the multiple transaction boundaries used by collection and enrichment services.

**Trade-off:** The global lock serializes mutation operations that might otherwise execute independently.

Finer-grained coordination could increase write throughput, but would require more complex scheduling and conflict-management rules.

## 3.6. Surrogate Keys and Natural Uniqueness

**Implemented approach:** Use generated integer primary keys and separate unique constraints on meaningful domain identifiers.

**Alternative:** Use IP addresses, source names, and threat names directly as primary keys.

**Justification:** Surrogate keys provide uniform and compact references between entities. Changes to source names or threat names do not require rewriting their referencing identifiers.

Natural uniqueness constraints preserve domain-level identity independently of generated keys.

**Trade-off:** Surrogate identifiers introduce additional lookups and supporting uniqueness constraints.

## 3.7. Independent Threat Classification Relations

**Implemented approach:** Represent threat definitions and their historical assessment associations through `threat_type` and `history_threat`.

**Alternative:** Store one threat identifier directly in `history`, store a list of categories within an attribute, or introduce classification relations only when classification processing is implemented.

**Justification:** Independent relations support many-to-many classification without duplicating observations or threat descriptions.

They also allow assessments to exist without classification.

**Trade-off:** The schema includes classification capabilities beyond the current ingestion workflow. This provides an extensible relational representation for subsequent threat categorization.

## 3.8. Process-Local API Credential Storage

**Implemented approach:** Maintain the AbuseIPDB API key in server process memory.

**Alternative:** Persist credentials in a protected configuration or secret-management system.

**Justification:** Process-local storage keeps external credentials separate from persistent intelligence data and integrates directly with the application settings.

**Trade-off:** The credential must be configured again after application restart. Multiple worker processes would require a shared credential-management mechanism.

The single-worker local deployment is consistent with the selected approach.

---

# Conclusion

ThreatScope implements a relational database-driven platform for collecting IP addresses, preserving historical reputation assessments, monitoring data collection operations, and conducting analytical investigations.

The database architecture separates independently existing domain entities, establishes referential relationships, and applies normalization to eliminate the principal anomalies of a combined observation relation.

Analytical SQL queries demonstrate joins, conditional aggregation, Common Table Expressions, latest-record selection, numerical bucketing, and generated time series.

Transaction management provides atomic batch persistence and operation traceability, while PostgreSQL session-level advisory locks coordinate conflicting API mutations.

The application integrates these mechanisms with external intelligence providers, a REST API, containerized deployment, and an interactive analytical interface.

The project demonstrates how relational database principles can be applied to a practical cybersecurity intelligence system and how architectural decisions can balance data integrity, historical preservation, analytical requirements, and implementation complexity.

---

# References

## Project Source Code

1. [ThreatScope — Project Repository](https://github.com/jokymoki/ThreatScope)

2. [Database schema — database/schema.sql](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/database/schema.sql)

3. [Database operations and analytics — src/db.py](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/src/db.py)

4. [Service logic and transactions — src/services.py](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/src/services.py)

5. [API implementation — src/api.py](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/src/api.py)

6. [DShield integration](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/src/dshield.py)

7. [AbuseIPDB integration](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/src/abuseipdb.py)

8. [API credential configuration](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/src/config.py)

9. [Database connection](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/src/database.py)

10. [Frontend implementation](https://github.com/jokymoki/ThreatScope/tree/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/frontend)

11. [Docker Compose configuration](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/docker-compose.yml)

12. [Dockerfile](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/Dockerfile)

13. [Earlier database model](https://github.com/jokymoki/ThreatScope/blob/c2889fb33667f907fcfd1f7aeb6563f3fd68f917/docs/IP%20Threat%20History%20Data%20Model-2026-10-22-192006.mmd)

## Technical Documentation

14. [PostgreSQL 17 — Constraints](https://www.postgresql.org/docs/17/ddl-constraints.html)

15. [PostgreSQL 17 — Explicit Locking and Advisory Locks](https://www.postgresql.org/docs/17/explicit-locking.html)

16. [PostgreSQL 17 — Transaction Isolation](https://www.postgresql.org/docs/17/transaction-iso.html)

17. [PostgreSQL 17 — Date and Time Functions](https://www.postgresql.org/docs/17/functions-datetime.html)

## Academic Materials

18. DSBA Databases 26/27. Group Project on Relational Database Design and SQL. Project assignment brief.

