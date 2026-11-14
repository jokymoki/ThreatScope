import psycopg

with psycopg.connect(
    host ="localhost",
    port = 54784,
    dbname = "postgres",
    user = "postgres",
    password = "12345"
) as conn:
    conn.execute("INSERT INTO ip (ip) VALUES (%s) ",
                ('192.0.2.100',))
    conn.rollback()

    cursor = conn.execute("SELECT * FROM ip")
    print(cursor.fetchone())
    conn.execute("INSERT INTO ip (ip) VALUES (%s) ",
                    ('192.0.2.101',))
    conn.commit()

    cursor = conn.execute("SELECT * FROM ip")
    print(cursor.fetchone())