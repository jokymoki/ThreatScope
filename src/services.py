import requests
import psycopg
from dshield import fetch_ips
from db import save_ips, create_import_run, finish_import_run
from db import  get_source_id, initialize_sources, get_ips_for_enrichment
from abuseipdb import check_ip
from db import get_ip_id, save_ip_history
from db import reset_database

def run_dshield_import(conn):
            ips = []
            

            initialize_sources(conn)
            conn.commit()

            #start of import_run
            dshield_source_id = get_source_id(conn, "DShield")
            dshield_import_id = create_import_run(conn, dshield_source_id)
            conn.commit()

    
            #Dshield
            try:

                ips = fetch_ips()

                print("Request successful")
                #print(ips)
                print(f"Number of ips: {len(ips)}")

                #saving ips and getting # of imported records
                records_imported = save_ips(conn, ips)

                #finishing import_run
                finish_import_run(conn, dshield_import_id, 'success', records_imported)
                conn.commit()
                


                print(
                    f"DShield import successful: "
                    f"{records_imported} new IPs"
                )

                thisdict = {
                    "source": "DShield",
                    "status": "success",
                    "ips_received": len(ips),
                    "records_imported": records_imported
                }

                return thisdict


            except (requests.exceptions.RequestException, psycopg.Error) as e:
                conn.rollback()

                finish_import_run(
                    conn,
                    dshield_import_id,
                    "failed",
                    0
                )

                conn.commit()

                thisdict = {
                    "source": "DShield",
                    "status": "failed",
                    "ips_received": len(ips),
                    "records_imported": 0,
                    "error": str(e)
                    }

                print(f"DShield import failed: {e}")

                return thisdict


def run_abuseipdb_enrichment(conn, limit=5):

            ips = get_ips_for_enrichment(conn, limit)

            if not ips:
                return {
                    "source": "AbuseIPDB",
                    "status": "skipped",
                    "ips_received": 0,
                    "records_imported": 0
                }
       # ====================================
            # STAGE 2: ABUSEIPDB
            # ====================================

            initialize_sources(conn)
            conn.commit()

            abuse_source_id = get_source_id(conn, "AbuseIPDB")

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

                    result = check_ip(ip)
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

                thisdict = {
                      "source": "AbuseIPDB", 
                      "status": "success",
                      "ips_received": len(ips),
                      "records_imported": checked_count

                        }
                
                print(
                    f"AbuseIPDB enrichment successful: "
                    f"{checked_count} records saved"
                )

                return thisdict

            except (
                requests.exceptions.RequestException,
                psycopg.Error,
                ValueError,
                KeyError,
                TypeError
            ) as e:
                conn.rollback()

                thisdict = {
                    "source": "AbuseIPDB", 
                    "status": "failed",
                    "ips_received": len(ips),
                    "records_imported": 0,
                    "error": str(e)

                    }

                finish_import_run(
                    conn,
                    abuse_import_id,
                    "failed",
                    0
                )

                conn.commit()

                print(f"AbuseIPDB enrichment failed: {e}")
                return thisdict
                

def run_database_reset(conn):
      try:
            reset_database(conn)
            conn.commit()
            thisdict = {
                  "status": "success",
                  "message": "Database successfully reset"
            }
            return thisdict
      except psycopg.Error as e:
            conn.rollback()
            thisdct = {
                  "status": "failed",
                  "message": "Database reset failed",
                  "error": str(e)
            }
            return thisdict