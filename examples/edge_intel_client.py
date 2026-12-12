"""Zero-dependency Python client & LangChain/CrewAI tool wrappers for CleanPage, MailCheck, and NetIntel Edge APIs.

Usage:
    python3 examples/edge_intel_client.py
    RAPIDAPI_KEY=your_key python3 examples/edge_intel_client.py
"""

from __future__ import annotations

import json
import os
import urllib.parse
import urllib.request
from typing import Any

SERVICES = {
    "cleanpage": (
        "cleanpage-web-to-markdown-metadata-tech-stack.p.rapidapi.com",
        "https://cleanpage-edge-api.jiratthapol.workers.dev",
    ),
    "mailcheck": (
        "mailcheck-email-disposable-mx-spf-dmarc-validator.p.rapidapi.com",
        "https://mailcheck-edge-api.jiratthapol.workers.dev",
    ),
    "netintel": (
        "netintel-whois-rdap-ip-geolocation-dns-lookup.p.rapidapi.com",
        "https://netintel-edge-api.jiratthapol.workers.dev",
    ),
}


def call_edge_api(
    service: str,
    path: str,
    params: dict[str, Any] | None = None,
    api_key: str | None = None,
    timeout: float = 12.0,
) -> dict[str, Any]:
    """Call CleanPage, MailCheck, or NetIntel via RapidAPI (if key set) or public sandbox."""
    rapid_host, sandbox_base = SERVICES[service]
    key = (api_key if api_key is not None else os.getenv("RAPIDAPI_KEY", "")).strip()
    base = f"https://{rapid_host}" if key else sandbox_base

    clean_params = {k: str(v) for k, v in (params or {}).items() if v is not None}
    qs = urllib.parse.urlencode(clean_params)
    url = f"{base}{path}?{qs}" if qs else f"{base}{path}"

    headers = {"Accept": "application/json", "User-Agent": "edge-intel-python/1.1.0"}
    if key:
        headers["X-RapidAPI-Key"] = key
        headers["X-RapidAPI-Host"] = rapid_host

    req = urllib.request.Request(url, headers=headers, method="GET")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def web_to_markdown(url: str, max_length: int = 12000) -> dict[str, Any]:
    """Convert any public webpage to clean LLM-ready Markdown + token estimate."""
    return call_edge_api("cleanpage", "/v1/markdown", {"url": url, "maxLength": max_length})


def validate_email(email: str) -> dict[str, Any]:
    """Validate email deliverability, disposable domains, typos, and MX/SPF/DMARC."""
    return call_edge_api("mailcheck", "/v1/validate", {"email": email})


def domain_whois(domain: str) -> dict[str, Any]:
    """Fetch official IANA RDAP Domain WHOIS (registrar, age, expiry, DNSSEC)."""
    return call_edge_api("netintel", "/v1/whois", {"domain": domain})


def build_langchain_tools() -> list[Any]:
    """Return LangChain StructuredTool wrappers (requires `pip install langchain-core`)."""
    from langchain_core.tools import tool  # type: ignore

    @tool("web_to_markdown")
    def lc_web_to_markdown(url: str) -> str:
        """Convert a public URL into clean Markdown for RAG/LLM reading."""
        return json.dumps(web_to_markdown(url))

    @tool("validate_email")
    def lc_validate_email(email: str) -> str:
        """Validate email deliverability, disposable status, and MX/SPF/DMARC."""
        return json.dumps(validate_email(email))

    @tool("domain_whois")
    def lc_domain_whois(domain: str) -> str:
        """Look up official RDAP domain WHOIS, registrar, domain age, and expiry."""
        return json.dumps(domain_whois(domain))

    return [lc_web_to_markdown, lc_validate_email, lc_domain_whois]


if __name__ == "__main__":
    md = web_to_markdown("https://example.com")
    mail = validate_email("hello@stripe.com")
    whois = domain_whois("stripe.com")
    assert md.get("ok") is True and md["data"]["title"] == "Example Domain"
    assert mail.get("ok") is True and mail["data"]["valid"] is True
    assert whois.get("ok") is True and whois["data"]["registered"] is True
    print(
        json.dumps(
            {
                "cleanpage_title": md["data"]["title"],
                "mailcheck_score": mail["data"]["score"],
                "netintel_registrar": whois["data"]["registrar"],
            },
            indent=2,
        )
    )
