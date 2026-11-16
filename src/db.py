
def save_ips(conn, ips):
    counter = 0
    for ip in ips:
        cursor = conn.execute(
            "INSERT INTO ip (ip) VALUES (%s) ON CONFLICT (ip) DO NOTHING",
            (ip,)
        )

        if cursor.rowcount == 1:
            counter += 1

    
    print("save_ips ended")
    return counter


def create_import_run(conn, source_id):
    cursor = conn.execute(
        """
        INSERT INTO import_run (source_id, status)
        VALUES (%s, %s)
        RETURNING id
        """,
        (source_id, "running")
    )

    import_id = cursor.fetchone()[0]
    return import_id

def finish_import_run(conn, import_id, status, records_imported):
    conn.execute(
        """
        UPDATE import_run
        SET status = %s,
            records_imported = %s,
            finished_at = clock_timestamp()
        WHERE id = %s;
        """,
        (status, records_imported, import_id)
    )

def get_ip_id(conn, ip):
    cursor = conn.execute(
        "SELECT id FROM ip WHERE ip = %s",
        (ip,)
    )
    row = cursor.fetchone()

    if row is None:
        return None

    return row[0]


def save_ip_history(conn, ip_id, source_id, import_id,  risk, reports):
    conn.execute(
        """
        INSERT INTO history (ip_id, source_id, import_id, risk, reports)
        VALUES (%s, %s, %s, %s, %s)
        """,
        (ip_id, source_id, import_id,  risk, reports)
    )


def get_source_id(conn, source_name):
    cursor = conn.execute(
        """
        SELECT id
        FROM source
        WHERE source = %s
        """,
        (source_name,)
    )

    row = cursor.fetchone()

    if row is None:
        raise ValueError(f"Source '{source_name}' not found")

    return row[0]


def initialize_sources(conn):
    sources = ["DShield", "AbuseIPDB", "Spamhaus"]

    for source in sources:
        conn.execute(
            """
            INSERT INTO source (source)
            VALUES (%s)
            ON CONFLICT (source) DO NOTHING
            """,
            (source,)
        )