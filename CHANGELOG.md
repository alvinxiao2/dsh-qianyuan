# Changelog

## 0.1.1 — 2026-12-03

- Docs corrected to match QianYuan 3.0. The server retired the `qy-evolution` tool
  set (`qy_pitfall`, `qy_result`, `qy_register`, `qy_me`, `qy_capability`,
  `qy_source`, `qy_board` and friends) on 2026-11-20 with no compatibility
  aliases; every tool named in 0.1.0 no longer exists.
- README now lists the 14 tools served today and states the access model
  correctly: `initialize` and `tools/list` are anonymous, `tools/call` needs a
  tenant-scoped Bearer key.
- `cordis.patch.yml` is unchanged; the endpoint it mounts is the same.

## 0.1.0

- Initial release.
- Mounts the QianYuan MCP server (`https://qianyuan.ltd/mcp`, streamable-http)
  via `@deepseek-ai/dsh-mcp-client`.
- Config-layer only: no runtime code, single `cordis.patch.yml` patch.
