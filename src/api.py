from fastapi import FastAPI, HTTPException
from db import get_all_ips, get_ip_id, get_ip_history, get_imports, get_stats
from database import get_connection
from services import run_dshield_import, run_abuseipdb_enrichment, run_database_reset
import psycopg
from fastapi import Query
import ipaddress
from typing import Literal
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path

#consts needed for front
BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"


def validate_ip(ip):
        try:
              ip = ipaddress.ip_address(ip)
              return str(ip)

        except ValueError:
              raise HTTPException(status_code=422, detail="Invalid IP address")
              
                
              

app = FastAPI()
app.mount(
       "/static",
       StaticFiles(directory=FRONTEND_DIR),
       name="static"
)

@app.get("/", include_in_schema=False)
def home():
       return FileResponse(FRONTEND_DIR / "index.html")

@app.get("/health")
async def health():
    return {
        "status": "ok",
        "service": "ThreatScope"
    }

@app.get("/ips")
def get_ips(limit: int = Query(default=20, ge=1, le=100), offset: int = Query(default = 0, ge=0), risk_level: Literal["low", "medium", "high", "unchecked"]| None = None):
    #connection to db
        with get_connection() as conn:
                result = get_all_ips(conn, limit, offset, risk_level)
                return result

@app.get("/ips/{ip}")
def get_ip(ip:str):
        #connection to db
        ip = validate_ip(ip)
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
        ip = validate_ip(ip)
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
               if result["status"] == "failed":
                      raise HTTPException(status_code=500, detail="Import failed")
               else:
                      return result
                      


@app.post("/enrichment/abuseipdb")
def start_abuseipdb_enrichment(limit: int =  Query(default=5, ge=1, le=50)):
       with get_connection() as conn:
              result = run_abuseipdb_enrichment(conn, limit)
              if result["status"] == "failed":
                     raise HTTPException(status_code=500, detail="Import failed")
              else:
                     return result
                     
                    
@app.delete("/database/reset")
def database_reset(confirm: str):
       if confirm == "RESET":
              with get_connection() as conn:
                     result = run_database_reset(conn)
                     if result["status"] == "failed":
                            raise HTTPException(status_code=500)
                     else:
                            return result
       else:
              raise HTTPException(status_code=400, detail="Incorrect confirmation")
              