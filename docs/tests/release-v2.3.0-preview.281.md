# agent-network (CLI) 2.3.0-preview.281

与 `@sleep2agi/agent-node` **2.5.0-preview.244** 精确配对。配套 Hub `@sleep2agi/commhub-server@0.9.0-preview.316`。

## Why

- **#4001 / `7b390d97`**：启动器（launcher）在委托密库加载与 exit-75 远程重启时重新读取最新密库并剥离已撤销的受管键，确保重启后的新 `agent-node` 与常驻子进程（如 OpenCode `serve`）不再继承旧密钥；同时上报 `launcher_secrets_delegated`。
- **#4005 / `6d8a8086`、#4007 / `d88cb774`、#4014 / `75c3e8b6` & #4025 / `3e277ea9`**：配套节点侧与服务端密库权限、启动前同步、孤儿回收与 OpenCode V2 attach 脚本硬化（注意 OpenCode V1 `opencode-attach.sh` 未改，仍含明文）。
- **#4029 / `763f574b`**：修复 Windows 上 daemon 子节点工作目录注册表（`child-workdirs.json`）的可读性校验。
- **#4032 / `dedd1e4e`**：`anet` 找 Claude 会话时改用 Claude 自己写的目录名规则（`_` 折叠、超 200 字截断加哈希），下划线目录与超长路径不再「找不到会话」；`encodeCwd` 未改，`channels/commhub` 目录命名不受影响。
- **配对同步**：`PAIRED_AGENT_NETWORK_VERSION` 升至 `2.3.0-preview.281`，`PAIRED_AGENT_NODE_VERSION` 升至 `2.5.0-preview.244`。

## Install

```bash
npm install -g @sleep2agi/agent-network@2.3.0-preview.281 @sleep2agi/agent-node@2.5.0-preview.244
```

## Upgrade

请先将 Hub 升至 `0.9.0-preview.316`（从线上 `.314` 升级会同时带上 `.315` 的 `#3986` 改动，详见 `.316` 发布说明），再升级本机 CLI 与 node 并对运行中节点执行一次彻底停起（macOS 请关闭所有旧 OpenCode 窗口重开）：

```bash
anet pair     # 应显示配对 2.3.0-preview.281 / 2.5.0-preview.244
anet upgrade  # 按 pair 打印的精确版本升级，完成后彻底停起节点一次
```

## Verified

- **已验证（`main@3e277ea91` 源码构建，Linux Ubuntu 24.04）**：`npm run typecheck`（`tsc --noEmit`）0 错、`npm run build` 与 `npm pack` 通过；`umask 0022` 下 240 个测试文件 `2337 pass / 21 skip / 0 fail`；版本配对与文档版本声明校验通过。
  - 另明确记录 **`umask 0002` 下 `src/scoped-secrets.test.ts` 失败**：兼属测试夹具（测试仅 `chmod 0700` 了 `.anet/nodes` 未设父目录 `.anet`）与既有产品边界问题（`bin/cli.ts:5275,7407,7925,11026` 创建 `.anet` 未显式设 `0o700`，在 Ubuntu 默认 `umask 0002` 下生成 `0775` 会被 `daemon-codex-inventory.ts` 写路径 `0o022` 权限检查拒掉；属既有行为，非本批引入）。
- **未验证（发版后必补）**：npm 正式包安装后的 `anet pair` / `anet upgrade` / ④+回归复测；macOS / Windows 真机交互验证（两件独立挂起项：`#5899` CI `native-turns` ~18% 偶发失败根因未查；此前 PR CI 原生 Windows 单次超时根因未证实）。
