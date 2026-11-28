_abuseipdb_api_key: str | None = None


def set_api_key(api_key: str) -> None:
    global _abuseipdb_api_key

    api_key = api_key.strip()

    if not api_key:
        raise ValueError("API key cannot be empty")

    _abuseipdb_api_key = api_key


def get_api_key() -> str | None:
    return _abuseipdb_api_key


def has_api_key() -> bool:
    return _abuseipdb_api_key is not None


def remove_api_key() -> None:
    global _abuseipdb_api_key

    _abuseipdb_api_key = None