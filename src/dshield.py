import requests 
import ipaddress

def fetch_ips():
    response = requests.get('https://feeds.dshield.org/feeds/top10.txt', timeout=10)
    response.raise_for_status()
    ips = parse_ips(response.text)
    return ips

def parse_ips(text):
    text = text.splitlines()
    
    ips = []
    for i in text:
        
        try:
            i = i.strip()
            ipaddress.ip_address(i)
            ips.append(i)
        except ValueError:
            continue

    ips = list(dict.fromkeys(ips))
    return ips




