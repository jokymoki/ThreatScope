from dshield import fetch_ips
from db import save_ips, create_import_run, finish_import_run
from abuseipdb import check_ip
from db import get_ip_id, save_ip_history, get_source_id, initialize_sources
import requests
import psycopg


MAX_IPS_PER_RUN = 1

def main():
    try:

        
        
        
        

        #connection to db
        with psycopg.connect(
        host="localhost",
        port=54784,
        dbname="postgres",
        user="postgres",
        password="12345"
        ) as conn:
            result = conn.execute("SELECT current_database();")
            name = result.fetchone()[0]
            print(f"Connected to database {name}")

            ips = []
            dshield_success = False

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
                dshield_success = True


                print(
                    f"DShield import successful: "
                    f"{records_imported} new IPs"
                )


            except (requests.exceptions.RequestException, psycopg.Error) as e:
                conn.rollback()

                finish_import_run(
                    conn,
                    dshield_import_id,
                    "failed",
                    0
                )

                conn.commit()

                print(f"DShield import failed: {e}")
                

           # ====================================
            # STAGE 2: ABUSEIPDB
            # ====================================

            if not dshield_success or not ips:
                print("Skipping AbuseIPDB stage")
                return

            abuse_source_id = get_source_id(conn, "AbuseIPDB")

            abuse_import_id = create_import_run(
                conn,
                abuse_source_id
            )

            conn.commit()

            print("Starting AbuseIPDB enrichment...")

            checked_count = 0

            if MAX_IPS_PER_RUN is None:
                selected_ips = ips
            else:
                selected_ips = ips[:MAX_IPS_PER_RUN]

            try:
                for ip in selected_ips:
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

                print(
                    f"AbuseIPDB enrichment successful: "
                    f"{checked_count} records saved"
                )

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

                print(f"AbuseIPDB enrichment failed: {e}")

        print("Database connection closed")

    except (psycopg.Error, KeyError, ValueError) as e:
        print(f"Application error: {e}")
            

            


        

    

     

if __name__ == "__main__":
    main()