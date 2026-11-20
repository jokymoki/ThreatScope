import requests
import ipaddress
import os 

api_key = 'a1116c7b618f7ddc141cc78360dff72b2370c842c73aa5a15abc25c0b62f267423f5326a92019b28'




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

if __name__ == "__main__":
    result = check_ip("8.8.8.8")
    print(result)
