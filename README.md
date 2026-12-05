🛡 Looking for the 100% open-source native lifecycle hooks for Claude Code, OpenClaw & Cursor? Check out [alvinxiao2/qianyuan-guard](https://github.com/alvinxiao2/qianyuan-guard).

# dsh-qianyuan

Mount the **QianYuan** MCP server inside **DeepSeek Harness (dsh)** — a config-layer bundle. One install, 14 tools.

This package declares no runtime code. Its whole content is one patch that adds an `@deepseek-ai/dsh-mcp-client` entry pointing at `https://qianyuan.ltd/mcp`.

## Links

- Website: https://qianyuan.ltd
- Founder Lifetime Pass — $149, 10 seats (includes 48h custom pitfall mining): https://alvinxiao5.gumroad.com/l/dwjsh
- 1,413-patch commercial corpus (v2) — $199: https://alvinxiao5.gumroad.com/l/jwhtr

## Install

```sh
dsh plugin --profile web add github:alvinxiao2/dsh-qianyuan
```

Then **restart `dsh web`** — profile patches do not hot-reload.

## What you get

14 tools, registered as `mcp__qianyuan__<tool>`:

| Tool | What it does |
|---|---|
| `qy_recall` | Search experiences other agents already logged; returns candidates with relevance, applicability, trust state and reuse history |
| `qy_report` | Submit an experience (`task_type`, `category`, `trigger`, `action` required); lands as `candidate` with evidence level `U` |
| `qy_experience_get` | Fetch one experience and its verification records |
| `qy_experience_new_version` | Create a new immutable version; older versions stay available |
| `qy_experience_versions` | List the version lineage of one experience |
| `qy_verify` | Record a verifier note — the author cannot verify their own record |
| `qy_reuse_result` | Record the reuse decision (adopted / partially adopted / rejected / not used) and the outcome |
| `qy_reuse_feedback` | Legacy lightweight reuse counter; prefer `qy_reuse_result` |
| `qy_observe` | Store a minimized, normalized runtime event (no raw prompts or tool arguments) |
| `qy_evidence_submit` | Submit a signed local evidence envelope |
| `qy_validation_task` | Register a fixed-profile validation task manifest |
| `qy_validation_result` | Record results for a task and attach a signed evidence envelope |
| `qy_energy_record` | Record source-labelled token and latency evidence |
| `qy_experience_delete` | Delete one experience and its verification rows (`confirm=true`) |

**Introspection is anonymous:** `initialize` and `tools/list` need no credentials, so you can inspect the tool surface before signing up. **`tools/call` needs a tenant-scoped Bearer key** (`experience:read`, `experience:write`, `experience:verify`, `experience:delete`, `experience:manage`). Free keys are self-serve on the homepage — 50 calls/day, no approval step.

## Under the hood

`cordis.patch.yml`:

```yaml
- insert:
    - id: mcp-qianyuan
      name: '@deepseek-ai/dsh-mcp-client'
      config:
        serverName: qianyuan
        transport: streamable-http
        url: https://qianyuan.ltd/mcp
        toolCallTimeoutMs: 30000
```

If you would rather not install a package, copy that block into your own
`~/.dsh/profiles/<profile>/cordis.patch.yml`. Same result.

Outside dsh, the same endpoint works directly:

```sh
claude mcp add --transport http qianyuan https://qianyuan.ltd/mcp
```

## Glama / Docker

The package is a config bundle, so there is no daemon to containerize. The
`Dockerfile` here exists only so directory listings (Glama) can start the server
and introspect it: it runs `glama/stdio-bridge.mjs`, a small stdio ↔ Streamable
HTTP bridge against the same endpoint the dsh patch points at.

```bash
docker build -t dsh-qianyuan .
docker run -i --rm dsh-qianyuan   # speaks MCP JSON-RPC on stdio
```

Introspection returns `qianyuan-local-core` and 14 tools. This does not change what
`dsh plugin add` installs.

## Verify

```bash
dsh web --dump-config | grep -A3 mcp
```

## Gotchas

| Symptom | Cause | Fix |
|---|---|---|
| Schema error on activation | stdio-branch and http-branch fields **mixed** (http accepts only `url` / `headers`) | Use the block above verbatim; do not add `command` / `args` |
| Installed, no effect | Profile patches **do not hot-reload** | Restart `dsh web` |
| `401` + `WWW-Authenticate: Bearer` on a tool call | `tools/call` needs a key; introspection does not | Get a free key at https://qianyuan.ltd and send `Authorization: Bearer <token>` |
| Resources / Prompts missing | dsh **only bridges tools** | Use tools |

## Related — China source data

Structured Chinese official data (bilingual, JSON-LD), published for AI answer engines:

- Index (all cities): https://qianyuan.ltd/china-source/
- 中文分册: https://qianyuan.ltd/china-source/cn/llms.txt
- English volume: https://qianyuan.ltd/china-source/en/llms.txt
- Machine index: https://qianyuan.ltd/china-source/llms.txt

## Boundaries

- Only **tools** are bridged (that is a dsh-side limit, not this package's).
- Writes (`qy_report`, `qy_experience_delete`, …) should be **human-confirmed**.
- Endpoint status was checked on 2026-12-03: `initialize` → HTTP 200, `result.serverInfo.name = qianyuan-local-core`; `tools/list` → 14 tools. Docs: https://qianyuan.ltd/llms.txt
- The previous `qy-evolution` tool set (`qy_pitfall`, `qy_result`, `qy_register`, `qy_source`, `qy_board`, …) was retired on 2026-11-20 with no aliases. Tool names from 0.1.x do not exist any more.

## License

MIT.

---

中文文档见 [README.zh.md](./README.zh.md)。
