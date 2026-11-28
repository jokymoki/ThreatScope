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
from db import (
    get_risk_distribution,
    get_risk_histogram,
    get_check_activity,
    get_import_activity,
    get_top_reported_ips,
    acquire_operation_lock,
    release_operation_lock
)

from config import (
    set_api_key,
    has_api_key,
    remove_api_key
)

from pydantic import BaseModel, SecretStr
from abuseipdb import check_ip
import requests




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
              if not acquire_operation_lock(conn):
                     raise HTTPException(
                            status_code=409,
                            detail="Another database operation is already running"
                     )
              try:
                     result = run_dshield_import(conn)
                     if result["status"] == "failed":
                            raise HTTPException(status_code=500, detail="Import failed")
                     else:
                            return result
              finally:
                     conn.rollback()
                     release_operation_lock(conn)

                      


@app.post("/enrichment/abuseipdb")
def start_abuseipdb_enrichment(
    limit: int = Query(default=5, ge=1, le=50)
):

    with get_connection() as conn:

        if not acquire_operation_lock(conn):
            raise HTTPException(
                status_code=409,
                detail="Another database operation is already running"
            )

        try:
            result = run_abuseipdb_enrichment(conn, limit)

            if result["status"] == "not_configured":
                raise HTTPException(
                    status_code=400,
                    detail="AbuseIPDB API key is not configured"
                )

            if result["status"] == "failed":
                raise HTTPException(
                    status_code=500,
                    detail="AbuseIPDB enrichment failed"
                )

            return result

        finally:
            conn.rollback()
            release_operation_lock(conn)
                     
                    
@app.delete("/database/reset")
def database_reset(confirm: str):
    if confirm != "RESET":
        raise HTTPException(
            status_code=400,
            detail="Incorrect confirmation"
        )

    with get_connection() as conn:
        if not acquire_operation_lock(conn):
            raise HTTPException(
                status_code=409,
                detail="Another database operation is already running"
            )

        try:
            result = run_database_reset(conn)

            if result["status"] == "failed":
                raise HTTPException(
                    status_code=500,
                    detail="Database reset failed"
                )

            return result

        finally:
            conn.rollback()
            release_operation_lock(conn)

#Analitical endpoints

@app.get("/analytics/risk-distribution")
def risk_distribution():
       with get_connection() as conn:
              result = get_risk_distribution(conn)
              return result

@app.get("/analytics/risk-histogram")
def risk_hist():
       with get_connection() as conn:
              result = get_risk_histogram(conn)
              return result

@app.get("/analytics/check-activity")
def check_activity(days: int = Query(default=7, ge=1, le=90)):
       with get_connection() as conn:
              result = get_check_activity(conn, days)
              return result

@app.get("/analytics/import-activity")
def import_activity(days: int = Query(default=7, ge=1, le=90)):
       with get_connection() as conn:
              result = get_import_activity(conn, days)
              return result
       
@app.get("/analytics/top-reported")
def top_reported(limit: int = Query(default=10, ge=1, le=50)):
       with get_connection() as conn:
              result = get_top_reported_ips(conn, limit)
              return result

@app.get("/settings/abuseipdb")
def get_abuseipdb_settings():
    return {
        "configured": has_api_key()
    }

class APIKeyRequest(BaseModel):
       api_key: SecretStr

@app.post("/settings/abuseipdb")
def save_abuseipdb_settings(data: APIKeyRequest):

    api_key = data.api_key.get_secret_value().strip()

    if not api_key:
        raise HTTPException(
            status_code=400,
            detail="API key cannot be empty"
        )

    try:
        check_ip("8.8.8.8", api_key)

    except requests.exceptions.HTTPError as e:

        if e.response is not None:
            status = e.response.status_code

            if status in (401, 403):
                raise HTTPException(
                    status_code=400,
                    detail="Invalid AbuseIPDB API key or insufficient permissions"
                )

            if status == 429:
                raise HTTPException(
                    status_code=429,
                    detail="AbuseIPDB rate limit exceeded"
                )

        raise HTTPException(
            status_code=502,
            detail="AbuseIPDB returned an error"
        )

    except requests.exceptions.RequestException:
        raise HTTPException(
            status_code=502,
            detail="Could not connect to AbuseIPDB"
        )

    set_api_key(api_key)

    return {
        "status": "success",
        "configured": True,
        "message": "API key successfully configured"
    }

@app.delete("/settings/abuseipdb")
def delete_abuseipdb_settings():

    remove_api_key()

    return {
        "status": "success",
        "configured": False,
        "message": "API key removed"
    }