/**
 * Client routing for CleanPage, MailCheck, and NetIntel Edge APIs.
 * Uses RapidAPI gateway when RAPIDAPI_KEY is set, or falls back to the
 * public Cloudflare Workers sandbox (rate-limited for quick evaluation).
 */

export const SERVICES = {
  cleanpage: {
    rapidHost: "cleanpage-web-to-markdown-metadata-tech-stack.p.rapidapi.com",
    sandboxBase: "https://cleanpage-edge-api.jiratthapol.workers.dev",
    rapidUrl: "https://rapidapi.com/jiratthapol/api/cleanpage-web-to-markdown-metadata-tech-stack",
  },
  mailcheck: {
    rapidHost: "mailcheck-email-disposable-mx-spf-dmarc-validator.p.rapidapi.com",
    sandboxBase: "https://mailcheck-edge-api.jiratthapol.workers.dev",
    rapidUrl: "https://rapidapi.com/jiratthapol/api/mailcheck-email-disposable-mx-spf-dmarc-validator",
  },
  netintel: {
    rapidHost: "netintel-whois-rdap-ip-geolocation-dns-lookup.p.rapidapi.com",
    sandboxBase: "https://netintel-edge-api.jiratthapol.workers.dev",
    rapidUrl: "https://rapidapi.com/jiratthapol/api/netintel-whois-rdap-ip-geolocation-dns-lookup",
  },
};

/**
 * Calls one of our 3 Edge APIs via RapidAPI (if RAPIDAPI_KEY is configured)
 * or via the free public sandbox.
 * @param {'cleanpage'|'mailcheck'|'netintel'} serviceKey
 * @param {string} path
 * @param {Record<string, string | number | boolean | undefined>} query
 * @param {{ apiKey?: string, fetchImpl?: typeof fetch }} [opts]
 */
export async function callEdgeApi(serviceKey, path, query = {}, opts = {}) {
  const svc = SERVICES[serviceKey];
  if (!svc) throw new Error(`Unknown service '${serviceKey}'`);

  const apiKey = (opts.apiKey ?? process.env.RAPIDAPI_KEY ?? "").trim();
  const fetchImpl = opts.fetchImpl ?? fetch;

  const base = apiKey ? `https://${svc.rapidHost}` : svc.sandboxBase;
  const url = new URL(`${base}${path}`);
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== "") {
      url.searchParams.set(k, String(v));
    }
  }

  const headers = {
    Accept: "application/json",
    "User-Agent": "edge-intel-mcp/1.0.0",
  };
  if (apiKey) {
    headers["X-RapidAPI-Key"] = apiKey;
    headers["X-RapidAPI-Host"] = svc.rapidHost;
  }

  const res = await fetchImpl(url.toString(), { method: "GET", headers });
  const text = await res.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = { raw: text };
  }

  if (res.status === 429) {
    return {
      ok: false,
      status: 429,
      error: "Rate limit reached on public sandbox. Set RAPIDAPI_KEY for higher quotas ($0 Basic / $9 Pro / $29 Ultra).",
      subscribeUrl: svc.rapidUrl,
      details: parsed,
    };
  }

  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      error: parsed?.error?.message || parsed?.message || `HTTP ${res.status}`,
      details: parsed,
    };
  }

  return parsed;
}
