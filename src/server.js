import { callEdgeApi } from "./client.js";

export const SERVER_INFO = {
  name: "edge-intel-mcp",
  version: "1.0.0",
};

export const PROTOCOL_VERSION = "2024-11-05";

export const TOOLS = [
  {
    name: "web_to_markdown",
    description:
      "Fetch any public URL and return clean, noise-stripped LLM-ready Markdown with headings, links, word count, and estimated token count (CleanPage Edge API).",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Public http(s) URL to convert to Markdown" },
        maxLength: { type: "integer", description: "Optional max character length (100-500000)" },
        mainOnly: { type: "boolean", description: "Strip nav/footer boilerplate (default true)" },
      },
      required: ["url"],
    },
  },
  {
    name: "web_metadata",
    description:
      "Extract OpenGraph, Twitter Cards, canonical URL, favicon, RSS/Atom feeds, and Schema.org JSON-LD from any public webpage.",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Public http(s) URL to inspect" },
      },
      required: ["url"],
    },
  },
  {
    name: "web_inspect",
    description:
      "Fingerprint website tech stack (frameworks, CMS, CDN, analytics, payments), discover public contact emails/social profiles/key pages, and audit HTTP security headers.",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Public http(s) URL to inspect" },
      },
      required: ["url"],
    },
  },
  {
    name: "web_extract_all",
    description:
      "All-in-one webpage intelligence: returns clean Markdown, OpenGraph/JSON-LD metadata, tech stack, and contact signals in a single call.",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Public http(s) URL to analyze" },
        maxLength: { type: "integer", description: "Optional max Markdown character length" },
      },
      required: ["url"],
    },
  },
  {
    name: "email_validate",
    description:
      "Validate an email address in real time: syntax, typo suggestion (didYouMean), 200+ disposable domain blocker, role/free classification, live MX/SPF/DMARC lookup, and 0-100 deliverability score (MailCheck Edge API).",
    inputSchema: {
      type: "object",
      properties: {
        email: { type: "string", description: "Email address to validate (e.g. hello@stripe.com)" },
      },
      required: ["email"],
    },
  },
  {
    name: "email_domain_audit",
    description:
      "Audit a domain's email security & deliverability posture (MX provider, SPF policy/lookup count, DMARC, BIMI, MTA-STS) with an A+ to F grade.",
    inputSchema: {
      type: "object",
      properties: {
        domain: { type: "string", description: "Domain name to audit (e.g. stripe.com)" },
      },
      required: ["domain"],
    },
  },
  {
    name: "domain_whois_rdap",
    description:
      "Official IANA RDAP Domain WHOIS lookup returning registrar, creation/expiration dates, domainAgeDays, daysUntilExpiry, nameservers, DNSSEC, and abuse email (NetIntel Edge API).",
    inputSchema: {
      type: "object",
      properties: {
        domain: { type: "string", description: "Domain name (e.g. stripe.com)" },
      },
      required: ["domain"],
    },
  },
  {
    name: "ip_or_dns_lookup",
    description:
      "Look up IP ownership/CIDR/country/abuse contact via RDAP (pass 'ip') OR full parallel DNS records A/AAAA/CNAME/MX/NS/TXT/CAA/SOA via Cloudflare DoH (pass 'domain').",
    inputSchema: {
      type: "object",
      properties: {
        ip: { type: "string", description: "IPv4 or IPv6 address (e.g. 1.1.1.1)" },
        domain: { type: "string", description: "Domain name for DNS lookup (e.g. cloudflare.com)" },
        dnsType: { type: "string", description: "DNS record type (ALL, A, AAAA, MX, NS, TXT, CNAME, CAA, SOA)" },
      },
    },
  },
];

/**
 * Executes an MCP tool call by name.
 * @param {string} name
 * @param {Record<string, any>} args
 * @param {{ apiKey?: string, fetchImpl?: typeof fetch }} [opts]
 */
export async function executeTool(name, args = {}, opts = {}) {
  switch (name) {
    case "web_to_markdown":
      return callEdgeApi("cleanpage", "/v1/markdown", { url: args.url, maxLength: args.maxLength, mainOnly: args.mainOnly }, opts);
    case "web_metadata":
      return callEdgeApi("cleanpage", "/v1/metadata", { url: args.url }, opts);
    case "web_inspect":
      return callEdgeApi("cleanpage", "/v1/inspect", { url: args.url }, opts);
    case "web_extract_all":
      return callEdgeApi("cleanpage", "/v1/extract", { url: args.url, maxLength: args.maxLength }, opts);
    case "email_validate":
      return callEdgeApi("mailcheck", "/v1/validate", { email: args.email }, opts);
    case "email_domain_audit":
      return callEdgeApi("mailcheck", "/v1/domain", { domain: args.domain }, opts);
    case "domain_whois_rdap":
      return callEdgeApi("netintel", "/v1/whois", { domain: args.domain }, opts);
    case "ip_or_dns_lookup":
      if (args.ip) return callEdgeApi("netintel", "/v1/ip", { ip: args.ip }, opts);
      if (args.domain) return callEdgeApi("netintel", "/v1/dns", { domain: args.domain, type: args.dnsType || "ALL" }, opts);
      throw new Error("Provide either 'ip' or 'domain'.");
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

/**
 * Handles a single JSON-RPC 2.0 MCP message and returns a response object (or null for notifications).
 * @param {object} msg
 * @param {{ apiKey?: string, fetchImpl?: typeof fetch }} [opts]
 */
export async function handleJsonRpcMessage(msg, opts = {}) {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0") {
    return { jsonrpc: "2.0", id: msg?.id ?? null, error: { code: -32600, message: "Invalid JSON-RPC 2.0 request" } };
  }

  const { id, method, params = {} } = msg;

  // Notifications have no id and expect no response
  if (id === undefined || id === null) {
    return null;
  }

  try {
    if (method === "initialize") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        },
      };
    }

    if (method === "ping") {
      return { jsonrpc: "2.0", id, result: {} };
    }

    if (method === "tools/list") {
      return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
    }

    if (method === "tools/call") {
      const toolName = params.name;
      const toolArgs = params.arguments || {};
      const data = await executeTool(toolName, toolArgs, opts);
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
          isError: data?.ok === false,
        },
      };
    }

    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    };
  } catch (err) {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        content: [{ type: "text", text: JSON.stringify({ ok: false, error: err?.message || String(err) }) }],
        isError: true,
      },
    };
  }
}
