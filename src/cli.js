#!/usr/bin/env node
import { createInterface } from "node:readline";
import { handleJsonRpcMessage } from "./server.js";

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });

rl.on("line", async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const msg = JSON.parse(trimmed);
    const res = await handleJsonRpcMessage(msg);
    if (res !== null) {
      process.stdout.write(`${JSON.stringify(res)}\n`);
    }
  } catch (err) {
    const errRes = {
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: `Parse error: ${err?.message || "invalid JSON"}` },
    };
    process.stdout.write(`${JSON.stringify(errRes)}\n`);
  }
});
