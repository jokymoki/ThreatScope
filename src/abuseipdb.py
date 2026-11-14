import requests
import ipaddress
import os 

api_key = api_key




def check_ip(ip):
    url = "https://api.abuseipdb.com/api/v2/check"

    headers = {
            "Key": api_key,
            "Accept": "application/json"
        }
    params = {
                "ipAddress": ip,
                "maxAgeInDays": 30
        }

    response = requests.get(
        url=url,
        headers=headers,
        params=params,
        timeout=10
        
    )
    response.raise_for_status()

    return response.json()

result = check_ip("8.8.8.8")
print(result)

data = result["data"]

ip = data["ipAddress"]

print(ip)
