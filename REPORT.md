# 1. Explanatory Note

## 1.1. Domain Description

### Project Overview

ThreatScope is a relational database-driven Threat Intelligence system designed to collect, store, manage, and analyze IP address reputation data obtained from external cybersecurity intelligence sources.

Modern information systems are exposed to various network-based threats, including malicious scanning, unauthorized access attempts, and automated attacks. Information about suspicious IP addresses is distributed across multiple external services, which makes systematic collection and historical analysis of such information relevant to cybersecurity investigations.

The primary objective of ThreatScope is to provide a centralized environment for collecting and analyzing IP reputation information while maintaining data integrity, historical consistency, and traceability of data collection operations.

The system uses PostgreSQL as its relational database management system and integrates with two external intelligence providers: DShield and AbuseIPDB.

### Target Users

The system is intended for the following categories of users:

- **Cybersecurity analysts**, who investigate suspicious IP addresses and analyze their reputation.
- **System administrators**, who require additional information about potentially malicious network activity.
- **Security researchers**, who analyze historical reputation data and threat-related patterns.
- **Students**, who study relational database design, SQL, and practical applications of Threat Intelligence systems.

The current implementation is an educational, locally deployed prototype rather than a production-scale cybersecurity platform.

### Key User Scenarios

The system supports the following primary user scenarios:

1. **IP Address Collection.** Users can retrieve IP addresses from DShield and store unique addresses in the relational database.

2. **Reputation Enrichment.** Users can obtain reputation scores and abuse report counts through AbuseIPDB. Each completed reputation check creates a historical database record.

3. **IP Investigation.** Users can search for specific IP addresses, filter records by risk category, and examine historical reputation information.

4. **Threat Analytics.** Users can analyze risk score distributions, historical check activity, import activity, and the most frequently reported IP addresses.

5. **Import Monitoring.** Users can examine the history of data collection and enrichment operations, including their execution status, timestamps, and number of processed records.

6. **Database Management.** Users can reset collected data while preserving predefined data source and threat type definitions.

7. **Integration Management.** Users can configure or remove their AbuseIPDB API key without storing confidential credentials in the relational database.

The relational database serves as the central component of the system, ensuring structured data storage, referential integrity, historical data preservation, and support for analytical SQL queries.


