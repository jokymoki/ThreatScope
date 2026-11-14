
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
    row = cursor.fecthone()

    if row is None:
        return None

    return row[0]