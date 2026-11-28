import requests

API_URL = "https://api.abuseipdb.com/api/v2/check"


def check_ip(ip: str, api_key: str):
    headers = {
        "Key": api_key,
        "Accept": "application/json"
    }

    params = {
        "ipAddress": ip,
        "maxAgeInDays": 30
    }

    response = requests.get(
        API_URL,
        headers=headers,
        params=params,
        timeout=10
    )

    response.raise_for_status()

    return response.json()
