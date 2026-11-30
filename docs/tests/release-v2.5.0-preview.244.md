# agent-node 2.5.0-preview.244

精确配对 CLI `@sleep2agi/agent-network@2.3.0-preview.281`，配套 Hub `@sleep2agi/commhub-server@0.9.0-preview.316`。

## Why

- **#4001 / `7b390d97`**：支持安全删除/撤销保险库密钥后的节点侧清理：清理受管环境变量与本地密库缓存；不支持热重载的常驻子进程（如 OpenCode V1/V2、`codex-app-server`）如实上报 `revoked_pending_restart`，待远程重启（exit 75）或冷停起替换子进程后再收敛为 `revoked_cleaned`，避免 Hub 误报已清理。
- **#4005 / `6d8a8086` & #4007 / `d88cb774`**：上报 `missing_secret_keys` 缺密钥明细并在 `report_status` 保留诊断字段，与服务端密库输入加固及权限边界保持一致。
- **#4012 / `10f0d8b5`（P1 ① OpenCode V2 缺密钥降级）**：OpenCode V2 重启后若某个已撤销密钥缺失，跳过该受影响 Provider 而不再直接崩溃退出；主模型对应密钥缺失时节点仍保持在线，调用受影响模型返回可读中文缺密钥提示，备用 Provider 保持可用。
- **#4013 / `46b561e6`（P1 ② OpenCode 可交付密钥声明）**：OpenCode V1 明确上报 `secret_grants_deliverable_keys: []`（V1 不透传自定义 Provider 密钥）；OpenCode V2 基于私有 0600 `opencode.json` 与 `config.json` `env`（含换名 `_envRef`）精确计算并上报可交付密钥集合，供 Hub 拒绝不可交付密钥的授权。
- **#4014 / `75c3e8b6`（P1 ③ 启动前密库同步与 SIGKILL 孤儿回收）**：启动常驻运行时前先执行一次预同步（`preStartSyncVaultGrants`），确保离线已撤密钥绝不进入首个 `serve` 进程且 `memory_only` 密钥经 X25519 封包直达首个进程而不落盘；新增 `managed-child-registry`，启动时自动回收上一次被 SIGKILL 遗留的孤儿进程（`opencode serve`、`codex app-server`、中段回合 `agy acp`/`claude`），并在发现存活孤儿或未决后代时 fail-closed 阻断 `revoked_cleaned` 收敛。
- **#4025 / `3e277ea9`（OpenCode V2 `opencode-attach.sh` 白名单硬化 + 遗留 attach TUI 守卫）**：
  - **适用范围与边界**：仅针对 **OpenCode V2**；**OpenCode V1 的 `opencode-attach.sh` 未改，仍含环境变量明文**（使用 V1 的节点暂勿授权密库密钥）。V2 生成的 `opencode-attach.sh` 改为严格环境变量白名单 + `exec env -i`，并按**已知登记来源**（密库授权 / 已撤清单 / Provider / `_envRef` / 保留键）排除对应环境变量名（即使同名撞上 `COLORTERM`/`LC_*`/`PATH`/`XDG_*` 也会排除）；**名字不在任何登记来源里的值不在保护范围**。
  - **存活遗留 attach TUI 守卫**：Linux 通过 `/proc` 扫描检测同节点存活遗留 attach TUI（对带 capabilities 的同 UID 进程如 Ubuntu 24.04 `systemd --user` 读 `/proc` 遇到 `EACCES`/`EPERM` 按非 attach 跳过，不误阻断正常撤销）并阻断过早收敛；**macOS 无 `/proc` 扫描，仅靠本地记录文件，升级前打开或未登记的旧窗口可能检测不全，建议升级后手动关掉所有 OpenCode 窗口再重开**。
- **#4016 / `80cddd2d`**：渠道附件下载增加按 chunk 空闲超时与回落清理。

## Install

```bash
npm install -g @sleep2agi/agent-network@2.3.0-preview.281 @sleep2agi/agent-node@2.5.0-preview.244
```

## Upgrade

已装旧版的机器请**先升 Hub 至 `0.9.0-preview.316`**，再同时升级 CLI 与 node，并**彻底停掉节点后重新启动一次**（macOS 用户请一并关闭所有旧 OpenCode 窗口后重开）：

```bash
npm install -g @sleep2agi/agent-network@2.3.0-preview.281 @sleep2agi/agent-node@2.5.0-preview.244
anet pair   # 应显示配对 2.3.0-preview.281 / 2.5.0-preview.244
```

旧版启动器拉起的节点无法在远程重启（exit 75）时重载最新密库状态，且旧版 OpenCode V2 可能遗留未受白名单约束的 `opencode-attach.sh`，因此升级后必须彻底停起一次。

## Verified

- **已验证（`main@3e277ea91` 源码构建，Linux Ubuntu 24.04）**：69 组密库/OpenCode/Codex 单元测试 `633 pass / 2 skip / 0 fail`；真进程全套 ④（OpenCode V2 `@opencode/cli@2.0.22` 含真实回合 + P1 ①/②/③ + SIGKILL 孤儿回收 + V2 `opencode-attach.sh` 0 命中；`codex app-server` SIGKILL 孤儿回收；`agy acp` 与 `claude` 仅在空隔离 `HOME`、无本机登录/真实密钥、无模型回合下验证二进制拉起 + SIGKILL 孤儿回收；判据 #7 15 枚假密钥全 0 命中）；`bun run build` 与 `npm pack --dry-run` 通过。另注：测试机有外网访问（`codex` 首次空 `CODEX_HOME` 触发过 `git clone openai/plugins.git`，`claude` 启动时对 `160.79.104.10:443` 有未认证连接但 0 模型请求）。
- **未验证（发版后必补 / 已知挂起项）**：npm 正式包安装复测；macOS / Windows 真机（仅 CI runner）；`agy acp` / `claude-agent-sdk` / `claude-code-cli` 完整对话回合；生产节点升级演练。两件独立挂起项分开记录：**`#5899`**（CI `native-turns` 约 18% 偶发失败，根因未查）与 **Windows 单次超时**（此前 PR CI 单次原生 Windows 超时，根因未证实）；另既有 `codex-app-server` 直接 `SIGTERM` 子进程残留已单独立卡 `#5905`。
