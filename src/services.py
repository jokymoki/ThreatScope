import requests
import psycopg

from dshield import fetch_ips
from abuseipdb import check_ip
from config import get_api_key

from db import (
    save_ips,
    create_import_run,
    finish_import_run,
    get_source_id,
    initialize_sources,
    get_ips_for_enrichment,
    get_ip_id,
    save_ip_history,
    reset_database
)


# ========================================
# DSHIELD IMPORT
# ========================================

def run_dshield_import(conn):
    ips = []

    initialize_sources(conn)
    conn.commit()

    dshield_source_id = get_source_id(conn, "DShield")

    dshield_import_id = create_import_run(
        conn,
        dshield_source_id
    )

    conn.commit()

    try:
        ips = fetch_ips()

        print("Request successful")
        print(f"Number of ips: {len(ips)}")

        records_imported = save_ips(conn, ips)

        finish_import_run(
            conn,
            dshield_import_id,
            "success",
            records_imported
        )

        conn.commit()

        print(
            f"DShield import successful: "
            f"{records_imported} new IPs"
        )

        return {
            "source": "DShield",
            "status": "success",
            "ips_received": len(ips),
            "records_imported": records_imported
        }

    except (
        requests.exceptions.RequestException,
        psycopg.Error
    ) as e:

        conn.rollback()

        finish_import_run(
            conn,
            dshield_import_id,
            "failed",
            0
        )

        conn.commit()

        print(f"DShield import failed: {e}")

        return {
            "source": "DShield",
            "status": "failed",
            "ips_received": len(ips),
            "records_imported": 0,
            "error": str(e)
        }


# ========================================
# ABUSEIPDB ENRICHMENT
# ========================================

def run_abuseipdb_enrichment(conn, limit=5):

    api_key = get_api_key()

    if api_key is None:
        return {
            "source": "AbuseIPDB",
            "status": "not_configured",
            "ips_received": 0,
            "records_imported": 0,
            "error": "AbuseIPDB API key is not configured"
        }

    ips = get_ips_for_enrichment(conn, limit)

    if not ips:
        return {
            "source": "AbuseIPDB",
            "status": "skipped",
            "ips_received": 0,
            "records_imported": 0
        }

    initialize_sources(conn)
    conn.commit()

    abuse_source_id = get_source_id(
        conn,
        "AbuseIPDB"
    )

    abuse_import_id = create_import_run(
        conn,
        abuse_source_id
    )

    conn.commit()

    print("Starting AbuseIPDB enrichment...")

    checked_count = 0

    try:
        for ip in ips:
            print(f"Checking {ip}...")

            result = check_ip(ip, api_key)

            data = result["data"]

            risk = data["abuseConfidenceScore"]
            reports = data["totalReports"]

            ip_id = get_ip_id(conn, ip)

            if ip_id is None:
                raise ValueError(
                    f"IP {ip} not found in database"
                )

            save_ip_history(
                conn,
                ip_id,
                abuse_source_id,
                abuse_import_id,
                risk,
                reports
            )

            checked_count += 1

            print(
                f"{ip}: risk={risk}, reports={reports}"
            )

        finish_import_run(
            conn,
            abuse_import_id,
            "success",
            checked_count
        )

        conn.commit()

        print(
            f"AbuseIPDB enrichment successful: "
            f"{checked_count} records saved"
        )

        return {
            "source": "AbuseIPDB",
            "status": "success",
            "ips_received": len(ips),
            "records_imported": checked_count
        }

    except (
        requests.exceptions.RequestException,
        psycopg.Error,
        ValueError,
        KeyError,
        TypeError
    ) as e:

        conn.rollback()

        finish_import_run(
            conn,
            abuse_import_id,
            "failed",
            0
        )

        conn.commit()

        print(
            f"AbuseIPDB enrichment failed: "
            f"{type(e).__name__}"
        )

        return {
            "source": "AbuseIPDB",
            "status": "failed",
            "ips_received": len(ips),
            "records_imported": 0,
            "error": "AbuseIPDB enrichment failed"
        }


# ========================================
# DATABASE RESET
# ========================================

def run_database_reset(conn):

    try:
        reset_database(conn)

        conn.commit()

        return {
            "status": "success",
            "message": "Database successfully reset"
        }

    except psycopg.Error as e:

        conn.rollback()

        return {
            "status": "failed",
            "message": "Database reset failed",
            "error": str(e)
        }
