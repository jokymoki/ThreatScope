from database import get_connection
from services import run_dshield_import, run_abuseipdb_enrichment
import requests
import psycopg



MAX_IPS_PER_RUN = 5

def main():
    try:

        #connection to db
        with get_connection() as conn:
            result = conn.execute("SELECT current_database();")
            name = result.fetchone()[0]
            print(f"Connected to database {name}")

            #DShield start
            dshield_result = run_dshield_import(conn)

            print(dshield_result)
            if dshield_result["status"] == "success":
                #AbuseIpdb start
                abuseipdb_result = run_abuseipdb_enrichment(conn, MAX_IPS_PER_RUN)
                print(abuseipdb_result)
            else:
                print("Skipping AbuseIPDB: DShield import failed")



           
                

           

        print("Database connection closed")

    except (psycopg.Error, KeyError, ValueError) as e:
        print(f"Application error: {e}")
            

            


        

    

     

if __name__ == "__main__":
    main()