# ThreatScope

IP Threat Intelligence & Historical Reputation Analysis Platform.

## Overview

ThreatScope is a database-driven cybersecurity platform designed to collect,
store, and analyze information about potentially suspicious IP addresses.

The platform integrates external threat intelligence providers with an
independent PostgreSQL database, enabling historical reputation analysis,
IP investigation, and statistical monitoring.

## Features

- Suspicious IP address collection through DShield.
- IP reputation enrichment through AbuseIPDB.
- Historical reputation tracking.
- Risk classification based on the latest assessment.
- IP search, filtering, and pagination.
- Interactive analytical dashboards.
- Collection and enrichment operation monitoring.
- Transaction management and concurrency control.
- Docker-based deployment.

## Technology Stack

- Python 3.12
- PostgreSQL 17
- FastAPI
- Psycopg
- Requests
- HTML, CSS, JavaScript
- Chart.js
- Docker and Docker Compose

## Architecture

```mermaid
flowchart TD
    User --> Frontend[Web Interface]
    Frontend --> API[FastAPI REST API]
    API --> Services[Service Layer]
    Services --> DB[Database Access Layer]
    Services --> DShield[DShield API]
    Services --> AbuseIPDB[AbuseIPDB API]
    DB --> PostgreSQL[(PostgreSQL)]
```

The application separates API endpoints, service logic, database operations,
external integrations, and presentation.

## Database Design

The database consists of six relational tables:

| Table | Description |
|---|---|
| `ip` | Unique IP address registry |
| `source` | Intelligence provider dictionary |
| `history` | Historical reputation assessments |
| `import_run` | Collection and enrichment operations |
| `threat_type` | Threat classification dictionary |
| `history_threat` | Assessment-to-threat associations |

```mermaid
erDiagram
    IP ||--o{ HISTORY : has
    SOURCE ||--o{ HISTORY : provides
    SOURCE |o--o{ IMPORT_RUN : identifies
    IMPORT_RUN |o--o{ HISTORY : contains
    HISTORY ||--o{ HISTORY_THREAT : classified_as
    THREAT_TYPE ||--o{ HISTORY_THREAT : defines
```

The database uses PostgreSQL's native INET type, primary and foreign keys,
unique constraints, and transactional data persistence.

## Risk Classification

| Category | Risk Score |
|---|---|
| Low | 0–24 |
| Medium | 25–74 |
| High | 75–100 |
| Unchecked | No historical assessment |
| Unknown | No risk score in the latest assessment |

Current reputation is derived from the latest stored assessment.
Individual historical observations are preserved for subsequent analysis.

## Installation

### Requirements

- Git
- Docker
- Docker Compose
- AbuseIPDB API key for reputation enrichment

### Quick Start

Clone the repository:

```bash
git clone https://github.com/jokymoki/ThreatScope.git
cd ThreatScope
```

Build and start the application:

```bash
docker compose up -d --build
```

Open the web interface:

http://localhost:8000

The database schema is initialized automatically when a new PostgreSQL
volume is created.

### API Key Configuration

1. Create an account at [AbuseIPDB](https://www.abuseipdb.com/).
2. Generate an API key.
3. Open the ThreatScope web interface.
4. Navigate to Integration Settings.
5. Enter and verify the API key.

The API key is stored in server process memory and must be configured
again after an application restart.

DShield collection does not require an AbuseIPDB API key.

### Stop the Application

```bash
docker compose down
```

Collected data is preserved in the PostgreSQL volume.

## Usage

1. Collect suspicious IP addresses through DShield.
2. Enrich stored addresses using AbuseIPDB.
3. Investigate individual IP addresses and their historical assessments.
4. Analyze reputation distributions and collection activity.
5. Monitor collection and enrichment operations.

## API Documentation

Interactive API documentation is available at:

http://localhost:8000/docs

## Project Structure

```text
ThreatScope/
├── database/
│   └── schema.sql
├── src/
│   ├── api.py
│   ├── main.py
│   ├── database.py
│   ├── db.py
│   ├── services.py
│   ├── config.py
│   ├── dshield.py
│   └── abuseipdb.py
├── frontend/
├── docs/
├── tests/
├── Dockerfile
├── docker-compose.yml
├── requirements.txt
├── REPORT.md
└── README.md
```

## Intelligence Providers

- [DShield](https://isc.sans.edu/) — suspicious IP address collection.
- [AbuseIPDB](https://www.abuseipdb.com/) — reputation assessments
  and abuse report statistics.

## Roadmap

- Integration with additional intelligence providers.
- Historical feed occurrence tracking.
- Source-specific reputation analytics.
- Automated collection and enrichment scheduling.
- Database indexing and query optimization.
- Automated threat classification.

## Documentation

Detailed information about database architecture, functional requirements,
normalization, SQL queries, transactions, and architectural decisions
is available in [REPORT.md](REPORT.md).

## Academic Context

Developed as part of the DSBA Databases 26/27 course at HSE University.

## Author

Andrei Mandrykin

HSE University, Faculty of Computer Science.