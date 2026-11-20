import psycopg

def get_connection():
    conn = psycopg.connect(
            host="localhost",
            port=54784,
            dbname="postgres",
            user="postgres",
            password="12345"
            )
    return conn