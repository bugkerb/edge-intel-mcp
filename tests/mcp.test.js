import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { callEdgeApi } from "../src/client.js";
import { handleJsonRpcMessage, TOOLS } from "../src/server.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const cliPath = resolve(__dirname, "../src/cli.js");

test("MCP protocol initialize, tools/list, and RapidAPI header routing work cleanly", async () => {
  const init = await handleJsonRpcMessage({ jsonrpc: "2.0", id: 1, method: "initialize" });
  assert.equal(init.result.serverInfo.name, "edge-intel-mcp");

  const list = await handleJsonRpcMessage({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.equal(list.result.tools.length, 8);
  assert.equal(TOOLS.length, 8);

  let seenUrl = "";
  let seenHeaders = {};
  const res = await callEdgeApi(
    "cleanpage",
    "/v1/markdown",
    { url: "https://example.com" },
    {
      apiKey: "test-rapid-key",
      fetchImpl: async (u, initOpts) => {
        seenUrl = u;
        seenHeaders = initOpts.headers;
        return new Response(JSON.stringify({ ok: true, data: { title: "Example" } }), { status: 200 });
      },
    }
  );
  assert.equal(res.ok, true);
  assert.match(seenUrl, /^https:\/\/cleanpage-web-to-markdown-metadata-tech-stack\.p\.rapidapi\.com\/v1\/markdown/);
  assert.equal(seenHeaders["X-RapidAPI-Key"], "test-rapid-key");

  const limited = await callEdgeApi(
    "mailcheck",
    "/v1/validate",
    { email: "a@b.com" },
    {
      apiKey: "",
      fetchImpl: async () => new Response(JSON.stringify({ ok: false }), { status: 429 }),
    }
  );
  assert.equal(limited.status, 429);
  assert.match(limited.subscribeUrl, /rapidapi\.com/);
});

test("Stdio MCP CLI executes live calls across CleanPage, MailCheck, and NetIntel", async () => {
  const child = spawn(process.execPath, [cliPath], { stdio: ["pipe", "pipe", "pipe"] });
  const lines = [];
  let buf = "";

  const responsesPromise = new Promise((resolveDone, rejectDone) => {
    const timer = setTimeout(() => rejectDone(new Error("MCP stdio test timed out")), 15000);
    child.stdout.on("data", (chunk) => {
      buf += chunk.toString();
      const parts = buf.split("\n");
      buf = parts.pop() || "";
      for (const p of parts) {
        if (p.trim()) lines.push(JSON.parse(p));
      }
      if (lines.length >= 4) {
        clearTimeout(timer);
        resolveDone(lines);
      }
    });
    child.on("error", rejectDone);
  });

  const send = (obj) => child.stdin.write(`${JSON.stringify(obj)}\n`);
  send({ jsonrpc: "2.0", id: 1, method: "initialize" });
  send({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "web_to_markdown", arguments: { url: "https://example.com" } } });
  send({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "email_validate", arguments: { email: "hello@stripe.com" } } });
  send({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "domain_whois_rdap", arguments: { domain: "stripe.com" } } });

  try {
    const replies = await responsesPromise;
    const byId = new Map(replies.map((r) => [r.id, r]));

    assert.equal(byId.get(1).result.serverInfo.name, "edge-intel-mcp");

    const web = JSON.parse(byId.get(2).result.content[0].text);
    assert.equal(web.ok, true);
    assert.equal(web.data.title, "Example Domain");

    const mail = JSON.parse(byId.get(3).result.content[0].text);
    assert.equal(mail.ok, true);
    assert.equal(mail.data.valid, true);

    const whois = JSON.parse(byId.get(4).result.content[0].text);
    assert.equal(whois.ok, true);
    assert.equal(whois.data.registered, true);
  } finally {
    child.kill("SIGTERM");
  }
});
