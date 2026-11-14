from dshield import fetch_ips
from db import save_ips, create_import_run, finish_import_run
import requests
import psycopg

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

            #start of import_run
            import_id = create_import_run(conn, 2)
            conn.commit()

            try:

                ips = fetch_ips()

                print("Request successful")
                #print(ips)
                print(f"Number of ips: {len(ips)}")

                #saving ips and getting # of imported records
                records_imported = save_ips(conn, ips)

                #finishing import_run
                finish_import_run(conn, import_id, 'success', records_imported)

                print("Connection closed successfully")

            except requests.exceptions.RequestException as e:
                conn.rollback()

                #finishing import_run
                finish_import_run(conn, import_id, 'failed', 0)
                conn.commit()

                print(f"Request failed: {e}")
                

            except psycopg.Error as e:
                conn.rollback()

                #finishing import_run
                finish_import_run(conn, import_id, 'failed', 0)
                conn.commit()

                print(f"Database error: {e}")
                
            

                
                

            

            


        

    except requests.exceptions.RequestException as e:
        print(f"Request failed: {e}")

    except psycopg.Error as e:
        print(f"Database error: {e}")

     

if __name__ == "__main__":
    main()