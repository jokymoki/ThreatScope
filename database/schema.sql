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
    status VARCHAR(100) NOT NULL CHECK (status IN ('running', 'success', 'failed'))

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