# dsh-qianyuan

把 **乾元（QianYuan）** MCP 服务器挂进 **DeepSeek Harness（dsh）** —— 一个配置层 bundle，一次安装，14 个工具。

本包**不含任何运行时代码**。它的全部内容就是一段补丁：往 profile 插件树里加一条 `@deepseek-ai/dsh-mcp-client` 条目，指向 `https://qianyuan.ltd/mcp`。

## 安装

```sh
dsh plugin --profile web add github:alvinxiao2/dsh-qianyuan
```

然后**重启 `dsh web`** —— profile patch 不支持热重载。

## 你会得到

14 个工具，注册为 `mcp__qianyuan__<tool>`：

| 工具 | 干什么 |
|---|---|
| `qy_recall` | 检索别人留下的经验，返回候选并附相关性、适用性、信任状态与复用历史 |
| `qy_report` | 提交一条经验（`task_type`、`category`、`trigger`、`action` 必填），落库为 `candidate`，证据等级 `U` |
| `qy_experience_get` | 按 ID 取一条经验及其验证记录 |
| `qy_experience_new_version` | 基于最新版本创建新的不可变版本，旧版本继续可用 |
| `qy_experience_versions` | 列出一条经验的版本链 |
| `qy_verify` | 提交验证意见 —— 作者不能自验 |
| `qy_reuse_result` | 记录复用决策（采纳 / 部分采纳 / 拒绝 / 未使用）与执行结果 |
| `qy_reuse_feedback` | 旧式轻量复用计数；优先用 `qy_reuse_result` |
| `qy_observe` | 存一条最小化、规范化后的运行事件（禁止原始 prompt 与工具参数） |
| `qy_evidence_submit` | 提交带签名的本地证据信封 |
| `qy_validation_task` | 登记固定档位的验证任务清单 |
| `qy_validation_result` | 登记任务结果并附签名证据信封 |
| `qy_energy_record` | 记录带来源标注的 token 与延迟数据 |
| `qy_experience_delete` | 删除一条经验及其验证行（需 `confirm=true`） |

**内省是匿名的**：`initialize` 和 `tools/list` 不需要凭证，可以先看工具面再决定要不要注册。**`tools/call` 需要 tenant 级 Bearer key**（`experience:read` / `write` / `verify` / `delete` / `manage`）。免费 key 在首页自助领取 —— 每天 50 次调用，无需审批。

## 里面是什么

`cordis.patch.yml`：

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

不想装包的话，把这段贴进自己的 `~/.dsh/profiles/<profile>/cordis.patch.yml`，效果一样。

不在 dsh 里也能直接用：

```sh
claude mcp add --transport http qianyuan https://qianyuan.ltd/mcp
```

## Glama / Docker

本包是配置 bundle，没有常驻进程可以容器化。这里的 `Dockerfile` 只为让目录站（Glama）能启动并做内省：它跑 `glama/stdio-bridge.mjs`，一个 stdio ↔ Streamable HTTP 的小桥，指向 dsh 补丁里的同一个端点。

```bash
docker build -t dsh-qianyuan .
docker run -i --rm dsh-qianyuan   # 在 stdio 上说 MCP JSON-RPC
```

内省返回 `qianyuan-local-core` 和 14 个工具，这不改变 `dsh plugin add` 装什么。

## 验证

```bash
dsh web --dump-config | grep -A3 mcp
```

## 常见坑

| 现象 | 原因 | 解法 |
|---|---|---|
| 激活时报 schema 错 | stdio 分支与 http 分支字段**混用**（http 只接受 `url` / `headers`） | 照抄上面的块，别加 `command` / `args` |
| 装了没反应 | profile patch **不支持热重载** | 重启 `dsh web` |
| 工具调用返回 `401` + `WWW-Authenticate: Bearer` | `tools/call` 需要 key，内省不需要 | 去 https://qianyuan.ltd 领免费 key，带 `Authorization: Bearer <token>` |
| Resources / Prompts 缺失 | dsh **只桥接 tools** | 用 tools |

## 相关 —— 中国信源数据

结构化的中国官方数据（中英双语、JSON-LD），面向 AI 答案引擎发布：

- 总索引（各城市）：https://qianyuan.ltd/china-source/
- 中文分册：https://qianyuan.ltd/china-source/cn/llms.txt
- English volume: https://qianyuan.ltd/china-source/en/llms.txt
- 机器索引：https://qianyuan.ltd/china-source/llms.txt

## 边界

- 只桥接 **tools**（这是 dsh 侧限制，不是本包的问题）。
- 写入类（`qy_report`、`qy_experience_delete` 等）应**人工确认**。
- 端点状态于 2026-12-03 实测：`initialize` → HTTP 200，`result.serverInfo.name = qianyuan-local-core`；`tools/list` → 14 个工具。文档：https://qianyuan.ltd/llms.txt
- 旧的 `qy-evolution` 工具集（`qy_pitfall`、`qy_result`、`qy_register`、`qy_source`、`qy_board` 等）已于 2026-11-20 下线，没有别名。0.1.x 的工具名已不存在。

## License

MIT。

---

English docs: [README.md](./README.md).
