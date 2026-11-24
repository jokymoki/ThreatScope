import requests
import psycopg
from dshield import fetch_ips
from db import save_ips, create_import_run, finish_import_run
from db import  get_source_id, initialize_sources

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

                

              