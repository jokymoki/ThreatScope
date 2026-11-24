from fastapi import FastAPI, HTTPException
from db import get_all_ips, get_ip_id, get_ip_history, get_imports, get_stats
from database import get_connection
from services import run_dshield_import, run_abuseipdb_enrichment
import psycopg



app = FastAPI()

@app.get("/health")
async def health():
    return {
        "status": "ok",
        "service": "ThreatScope"
    }

@app.get("/ips")
def get_ips():
    #connection to db
        with get_connection() as conn:
                result = get_all_ips(conn)
                return result

@app.get("/ips/{ip}")
def get_ip(ip:str):
         #connection to db
        with get_connection() as conn:
                ip_id = get_ip_id(conn, ip)

                if ip_id is None:
                        raise HTTPException(
                                status_code=404,
                                detail="IP address not fond"
                        )
                
                thisdict = {
                        "id": ip_id,
                        "ip": ip
                }

                

                return thisdict

@app.get("/ips/{ip}/history")
def get_history(ip: str):
         #connection to db
        with get_connection() as conn:
                ip_id = get_ip_id(conn, ip)

                if ip_id is None:
                        raise HTTPException(
                                status_code=404,
                                detail="IP address not found"
                        )

                history = get_ip_history(conn, ip_id)

                return history

@app.get("/imports")
def get_imports_endpoint():
    #connection to db
    with get_connection() as conn:
            result = get_imports(conn)

            return result
            

@app.get("/stats")
def get_stats_endpoint():
        #connection to db
        with get_connection() as conn:
                result = get_stats(conn)
                return result


@app.post("/imports/dshield")
def start_dshield_import():
        #connection to db
        with get_connection() as conn:
               result = run_dshield_import(conn)
               return result


@app.post("/enrichment/abuseipdb")
def start_abuseipdb_enrichment(limit: int = 5):
       with get_connection() as conn:
              result = run_abuseipdb_enrichment(conn, limit)
              return result
                    

        
                            
                            
                            
        