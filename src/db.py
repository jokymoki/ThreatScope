#Consts for db
OPERATION_LOCK_ID = 1001

def acquire_operation_lock(conn):
    cursor = conn.execute(
        """
        SELECT pg_try_advisory_lock(%s);
        """,
        (OPERATION_LOCK_ID,)
    )

    result = cursor.fetchone()[0]

    return result

def release_operation_lock(conn):
    cursor = conn.execute(
        """
        SELECT pg_advisory_unlock(%s);
        """,
        (OPERATION_LOCK_ID,)
    )

    result = cursor.fetchone()[0]

    return result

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

def get_all_ips(conn, limit=20, offset=0, risk_level=None):


    query = """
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
    """

    if risk_level == "low":
        query += " WHERE latest.risk BETWEEN 0 AND 24"
    elif risk_level == "medium":
        query += " WHERE latest.risk BETWEEN 25 AND 74"
    elif risk_level == "high":
        query += " WHERE latest.risk >= 75"
    elif risk_level == "unchecked":
        query += " WHERE latest.checked_at IS NULL"

    query += """
            ORDER BY ip.id ASC
            LIMIT %s
            OFFSET %s;
    """

    cursor = conn.execute(query, (limit, offset))

    row = cursor.fetchall()
    result = []

    

    for item in row:
        thisdict = {}
        thisdict["id"] = item[0]
        thisdict["ip"] = str(item[1])
        thisdict["risk"] = item[2]
        thisdict["checked_at"] = item[3].isoformat() if item[3] is not None else None
        result.append(thisdict)

    return result

def get_ip_history(conn, ip_id):
    cursor = conn.execute(
        """
        SELECT s.source, h.risk, h.reports, h.checked_at

        FROM history AS h

        JOIN source AS s ON h.source_id = s.id

        WHERE h.ip_id = %s

        ORDER BY h.checked_at DESC
        """,
        (ip_id,)
    )

    rows = cursor.fetchall()

    result = []

    for item in rows:
        thisdict = {
            "source": item[0],
            "risk": item[1],
            "reports": item[2],
            "checked_at": item[3].isoformat()
        }

        result.append(thisdict)

    return result

def get_imports(conn):
    cursor = conn.execute(
        """
        SELECT ir.id, s.source, ir.status, ir.records_imported, ir.started_at, ir.finished_at
        FROM import_run AS ir
        JOIN source AS s ON ir.source_id = s.id

        

        ORDER BY ir.started_at DESC
        """

    )

    rows = cursor.fetchall()

    result = []

    for item in rows:
        thisdict = {
            "id": item[0],
            "source": item[1],
            "status": item[2],
            "records_imported": item[3],
            "started_at": item[4].isoformat(),
            "finished_at": item[5].isoformat() if item[5] is not None else None
        }

        result.append(thisdict)

    return result

def get_stats(conn):
    cursor = conn.execute(
        """
        SELECT COUNT(*)
        FROM ip
        """
    )

    total_ips = cursor.fetchone()[0]

    cursor = conn.execute(
        """
        SELECT COUNT(*)
        FROM history
        """
    )

    total_checks = cursor.fetchone()[0]

    cursor = conn.execute(
        """
        SELECT COUNT(*)
        FROM import_run
        """
    )

    total_imports = cursor.fetchone()[0]

    cursor = conn.execute(
        """
        SELECT COUNT(*)
        FROM(
            SELECT DISTINCT ON (ip_id)
                ip_id,
                risk,
                checked_at
            FROM history
            ORDER BY ip_id, checked_at DESC, id DESC
        ) AS latest
        WHERE latest.risk >= 75;
        """
    )

    high_risk_ips = cursor.fetchone()[0]


    thisdict = {
        "total_ips": total_ips,
        "total_checks": total_checks,
        "total_imports": total_imports,
        "high_risk_ips": high_risk_ips

    }

    return thisdict


def get_ips_for_enrichment(conn, limit):
    cursor = conn.execute(
        """
        SELECT ip.ip
        FROM ip
        LEFT JOIN history
            ON ip.id = history.ip_id
        GROUP BY ip.id, ip.ip
        ORDER BY MAX(history.checked_at) ASC NULLS FIRST,
                 ip.id ASC
        LIMIT %s;
        """,
        (limit,)
    )

    rows = cursor.fetchall()
    ips = []
    for i in rows:
        ips.append(str(i[0]))

    return ips


def reset_database(conn):
      conn.execute(
            """
            TRUNCATE TABLE
                history_threat,
                history,
                import_run,
                ip
            RESTART IDENTITY;
            """
      )

def get_risk_distribution(conn):
    cursor = conn.execute(
        """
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
            ORDER BY ip_id, checked_at DESC, id DESC
        ) AS latest

        ON ip.id = latest.ip_id;
        """
    )

    res = cursor.fetchone()

    thisdict = {
        "high": res[0],
        "medium": res[1],
        "low": res[2],
        "unchecked": res[3],
        "unknown": res[4]
    }

    return thisdict

def get_risk_histogram(conn):
    cursor = conn.execute(
        """
        WITH latest AS (
            SELECT DISTINCT ON (ip_id)
                ip_id,
                risk
            FROM history
            ORDER BY ip_id, checked_at DESC, id DESC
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
        """
    )

    rows = cursor.fetchall()
    thislist = [
        {"range": "0-9", "count": rows[0][1]},
        {"range": "10-19", "count": rows[1][1]},
        {"range": "20-29", "count": rows[2][1]},
        {"range": "30-39", "count": rows[3][1]},
        {"range": "40-49", "count": rows[4][1]},
        {"range": "50-59", "count": rows[5][1]},
        {"range": "60-69", "count": rows[6][1]},
        {"range": "70-79", "count": rows[7][1]},
        {"range": "80-89", "count": rows[8][1]},
        {"range": "90-100", "count": rows[9][1]}

    ]

    return thislist

def get_check_activity(conn, days=7):
    cursor = conn.execute(
        """
        WITH dates AS (
            SELECT generate_series(
                CURRENT_DATE - (%s - 1),
                CURRENT_DATE,
                INTERVAL '1 day'
            )::date AS day
        ),

        activity AS (
            SELECT
                checked_at::date AS day,
                COUNT(*) AS checks

            FROM history

            WHERE checked_at >= CURRENT_DATE - (%s - 1)
                AND checked_at < CURRENT_DATE + 1

            GROUP BY checked_at::date
        )

        SELECT
            dates.day,
            COALESCE(activity.checks, 0) AS checks

        FROM dates

        LEFT JOIN activity
            ON dates.day = activity.day

        ORDER BY dates.day;
        """,
        (days, days)
    )

    rows = cursor.fetchall()

    thislist = []
    for row in rows:
        thisdict = {"date": row[0].isoformat(), "count": row[1]}
        thislist.append(thisdict)

    return thislist


def get_import_activity(conn, days=7):
    cursor = conn.execute(
        """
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

            GROUP BY finished_at::date, source_id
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

        ORDER BY dates.day, source.source;
        """,
        (days, days)
    )

    rows = cursor.fetchall()

    thislist = []

    for row in rows:
        thisdict = {
            "date": row[0].isoformat(),
            "source": row[1],
            "count": row[2]
        }

        thislist.append(thisdict)

    return thislist


def get_top_reported_ips(conn, limit=10):
    cursor = conn.execute(
        """
        WITH latest AS (
            SELECT DISTINCT ON (ip_id)
                ip_id,
                source_id,
                risk,
                reports,
                checked_at

            FROM history

            ORDER BY ip_id, checked_at DESC, id DESC
        )

        SELECT
            ip.ip,
            latest.risk,
            latest.reports,
            source.source,
            latest.checked_at

        FROM latest

        JOIN ip
            ON latest.ip_id = ip.id

        JOIN source
            ON latest.source_id = source.id

        WHERE latest.reports IS NOT NULL

        ORDER BY
            latest.reports DESC,
            latest.risk DESC NULLS LAST,
            ip.id ASC

        LIMIT %s;
        """,
        (limit,)
    )

    rows = cursor.fetchall()

    thislist = []

    for row in rows:
        thisdict = {
            "ip": str(row[0]),
            "risk": row[1],
            "reports": row[2],
            "source": row[3],
            "checked_at": row[4].isoformat()
        }

        thislist.append(thisdict)

    return thislist

   