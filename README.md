# edge-intel-mcp

> **Zero-dependency MCP Server for Claude, Cursor, Windsurf & Antigravity**
> Give any AI agent 8 fast edge intelligence tools in 10 seconds: **Web-to-Clean-Markdown**, **JSON-LD/OpenGraph**, **Tech-Stack & Contact Inspector**, **Email Deliverability & MX/SPF/DMARC Audit**, **Official RDAP WHOIS**, and **IP/DNS Lookup**.

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-bugkerb-edge-intel-mcp-729ee3a0/badge.svg)](https://www.tensorblock.co/mcp/servers/github-bugkerb-edge-intel-mcp-729ee3a0)

[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-34d399)](#quick-install)
[![Node >= 18](https://img.shields.io/badge/node-%3E%3D18-60a5fa)](#quick-install)
[![License: MIT](https://img.shields.io/badge/license-MIT-a78bfa)](#license)

---

## Included Tools (8 Tools · 3 Cloudflare Edge APIs)

| Tool | Powered By | What It Does |
| --- | --- | --- |
| `web_to_markdown` | [CleanPage Edge API](https://rapidapi.com/jiratthapol/api/cleanpage-web-to-markdown-metadata-tech-stack) | Converts any public URL to noise-free LLM Markdown + headings + token estimate |
| `web_metadata` | CleanPage Edge API | Extracts OpenGraph, Twitter Cards, canonical, RSS/Atom, and Schema.org JSON-LD |
| `web_inspect` | CleanPage Edge API | Fingerprints tech stack, discovers public emails/socials/key pages, audits HTTP security |
| `web_extract_all` | CleanPage Edge API | Unified Markdown + Metadata + Tech Stack + Signals in 1 call |
| `email_validate` | [MailCheck Edge API](https://rapidapi.com/jiratthapol/api/mailcheck-email-disposable-mx-spf-dmarc-validator) | Validates syntax, typos (`didYouMean`), 200+ disposable domains, MX/SPF/DMARC & 0-100 score |
| `email_domain_audit` | MailCheck Edge API | Audits domain MX/SPF/DMARC/BIMI/MTA-STS with an `A+`–`F` security grade |
| `domain_whois_rdap` | [NetIntel Edge API](https://rapidapi.com/jiratthapol/api/netintel-whois-rdap-ip-geolocation-dns-lookup) | Official IANA RDAP Domain WHOIS (registrar, dates, `domainAgeDays`, expiry, DNSSEC) |
| `ip_or_dns_lookup` | NetIntel Edge API | RDAP IP CIDR/country/org/abuse lookup OR full parallel DNS (`A, AAAA, MX, NS, TXT, CAA, SOA`) |

---

## Quick Install (Zero Setup — Works Immediately)

Works out of the box with the free public sandbox (rate-limited for evaluation). Add your `RAPIDAPI_KEY` anytime for production quotas (`$0 Basic` / `$9 Pro` / `$29 Ultra`).

### Claude Desktop (`claude_desktop_config.json`)
```json
{
  "mcpServers": {
    "edge-intel": {
      "command": "npx",
      "args": ["-y", "github:bugkerb/edge-intel-mcp"],
      "env": {
        "RAPIDAPI_KEY": "OPTIONAL_YOUR_RAPIDAPI_KEY"
      }
    }
  }
}
```

### Cursor / Windsurf / Antigravity (`mcp.json`)
```json
{
  "mcpServers": {
    "edge-intel": {
      "command": "npx",
      "args": ["-y", "github:bugkerb/edge-intel-mcp"],
      "env": {
        "RAPIDAPI_KEY": "OPTIONAL_YOUR_RAPIDAPI_KEY"
      }
    }
  }
}
```

---

## Get a Production API Key (Free Tier Available)

Subscribe to one or all 3 hosted Cloudflare Edge APIs on RapidAPI (1 single `RAPIDAPI_KEY` unlocks whichever APIs you subscribe to):
1. **CleanPage Edge API (`$0 / $9 / $29`):** https://rapidapi.com/jiratthapol/api/cleanpage-web-to-markdown-metadata-tech-stack
2. **MailCheck Edge API (`$0 / $9 / $29`):** https://rapidapi.com/jiratthapol/api/mailcheck-email-disposable-mx-spf-dmarc-validator
3. **NetIntel Edge API (`$0 / $9 / $29`):** https://rapidapi.com/jiratthapol/api/netintel-whois-rdap-ip-geolocation-dns-lookup

---

## Python / LangChain / CrewAI Integration (Zero Dependencies)

Use [`examples/edge_intel_client.py`](./examples/edge_intel_client.py) directly in Python scripts, RAG pipelines, LangChain, or CrewAI agents:

```bash
RAPIDAPI_KEY=your_key python3 examples/edge_intel_client.py
```

---

## Local Development & Tests

```bash
git clone https://github.com/bugkerb/edge-intel-mcp.git
cd edge-intel-mcp
npm test
```

## License

MIT
