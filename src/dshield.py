import requests
import ipaddress
import xml.etree.ElementTree as ET

URL = "https://isc.sans.edu/api/topips/records/100"

MAX_IPS = 100


def parse_ips(data):
    root = ET.fromstring(data)

    ips = []

    for item in root.findall(".//ipaddress"):
        raw_ip = item.findtext("source")

        if not raw_ip:
            continue

        raw_ip = raw_ip.strip()

        try:
            if "." in raw_ip and ":" not in raw_ip:
                raw_ip = ".".join(
                    str(int(part))
                    for part in raw_ip.split(".")
                )

            ip = str(ipaddress.ip_address(raw_ip))

            ips.append(ip)

        except ValueError:
            continue

    return list(dict.fromkeys(ips))[:MAX_IPS]


def fetch_ips():
    response = requests.get(URL, timeout=15)

    response.raise_for_status()

    try:
        return parse_ips(response.text)

    except ET.ParseError as e:
        raise requests.exceptions.RequestException(
            "Invalid DShield response"
        ) from e




