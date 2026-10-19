# Glama introspection wrapper for dsh-qianyuan.
#
# The package itself is a config-layer bundle (cordis.patch.yml) and declares no
# runtime code — the actual MCP server is remote (https://qianyuan.ltd/mcp).
# Glama's listing check requires a container that starts and answers MCP
# introspection over stdio, so this image runs the minimal bridge in
# glama/stdio-bridge.mjs against the same endpoint the dsh patch points at.
#
# Nothing here changes what `dsh plugin add github:alvinxiao2/dsh-qianyuan`
# installs: the patch file is untouched.

FROM node:22-alpine

WORKDIR /app
COPY glama/stdio-bridge.mjs ./stdio-bridge.mjs

ENV NODE_ENV=production
ENV MCP_REMOTE_URL=https://qianyuan.ltd/mcp

# JSON-RPC over stdio -> Streamable HTTP (initialize, tools/list, tools/call).
CMD ["node", "/app/stdio-bridge.mjs"]
