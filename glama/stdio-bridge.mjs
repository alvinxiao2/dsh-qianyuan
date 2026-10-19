#!/usr/bin/env node
// Minimal stdio <-> Streamable HTTP bridge for the QianYuan MCP endpoint.
//
// Why this exists: dsh-qianyuan is a config-layer bundle (no runtime code), but
// Glama's listing check needs a container that starts and answers MCP
// introspection over stdio. This bridge speaks newline-delimited JSON-RPC on
// stdin/stdout and forwards to the same remote endpoint the dsh patch points at.
//
// It keeps the mcp-session-id returned by the remote initialize response and
// sends it on every later request, which is what the endpoint requires.

const ENDPOINT = process.env.MCP_REMOTE_URL || "https://qianyuan.ltd/mcp";
const PROTOCOL = "2025-06-18";

let sessionId = null;
let buffer = "";

function log(...args) {
  console.error("[bridge]", ...args);
}

function send(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
}

// Streamable HTTP replies either as application/json or as an SSE stream.
// Pull every `data:` payload out of an SSE body.
function parseBody(text) {
  const out = [];
  const trimmed = text.trim();
  if (!trimmed) return out;
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      out.push(JSON.parse(trimmed));
      return out;
    } catch {
      /* fall through to SSE parsing */
    }
  }
  for (const line of trimmed.split(/\r?\n/)) {
    if (!line.startsWith("data:")) continue;
    const payload = line.slice(5).trim();
    if (!payload || payload === "[DONE]") continue;
    try {
      out.push(JSON.parse(payload));
    } catch {
      /* ignore malformed frame */
    }
  }
  return out;
}

async function forward(msg) {
  const headers = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    "mcp-protocol-version": PROTOCOL,
  };
  if (sessionId) headers["mcp-session-id"] = sessionId;

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers,
    body: JSON.stringify(msg),
  });

  const sid = res.headers.get("mcp-session-id");
  if (sid) sessionId = sid;

  const text = await res.text();
  const replies = parseBody(text);

  if (!res.ok && replies.length === 0) {
    log("HTTP", res.status, text.slice(0, 300));
  }

  // Notifications (no id) get 202 + empty body: nothing to emit.
  for (const reply of replies) {
    if (reply && Object.prototype.hasOwnProperty.call(reply, "id")) send(reply);
  }
}

async function handle(line) {
  if (!line.trim()) return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    send({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: "Parse error" },
    });
    return;
  }
  try {
    await forward(msg);
  } catch (err) {
    if (msg && Object.prototype.hasOwnProperty.call(msg, "id")) {
      send({
        jsonrpc: "2.0",
        id: msg.id,
        error: { code: -32603, message: String(err && err.message ? err.message : err) },
      });
    }
  }
}

let chain = Promise.resolve();
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;
  let idx;
  while ((idx = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, idx);
    buffer = buffer.slice(idx + 1);
    chain = chain.then(() => handle(line));
  }
});
process.stdin.on("end", () => {
  chain = chain.then(() => process.exit(0));
});
