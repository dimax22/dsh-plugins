# DSH 插件同步与跨设备更新方案

> 结论先行：`dsh-sync-station` **不能**独立完成“所有插件代码同步到 GitHub + 代码更新自动同步到其他设备”。
> 它只同步会话、工作区、预设和**插件清单**，不传插件本体；本地 `link:` / `file:` 插件会被它视为“仅本机”而完全排除。
> 在当前的 DSH 0.3.0-rc.5 上，它在设置页直接显示“这个 Harness 没有提供连接校验服务，同步功能已停用”，因此目前连状态同步也不能用。

## 本次 GitHub 安装修复（已完成）

- `ERR_PNPM_EPERM importPackage ...node_modules\@local\ai-model-radar` 的根因：profile 的 `node_modules\@local\ai-model-radar` 还指向旧本地路径的 Windows Junction，pnpm 无法把它重命名替换成 GitHub 包。不是 allowBuilds 权限问题。
- 已只删除这个 Junction（工作区源码没有删除），然后用 GitHub 地址重新安装成功（pnpm exit 0）。
- 修复独立仓库安装后，`profile/package.json` 里曾是：
  ```json
  "@local/ai-model-radar": "git+https://github.com/dimax22/ai-model-radar.git"
  ```
  `node_modules/@local/ai-model-radar` 曾是来自远程 commit `45d85ff` 的普通目录（没有 `.git`）。随后已归档到总仓库，当前状态见下一节。
- 安装后插件管理器的自动识别报了 `ambiguous-install`；已用条目 `include:ai-model-radar` 重新启用成功。接口验证返回 11 个能力、891 行数据。
- 命令行里的 `allowBuilds` 提示是 dsh CLI 的通用后置提示；本插件 `package.json` 没有 `prepare` / `install` 脚本，不需要添加 allowBuilds。
- 失败安装时工作区的 `.git` 元数据不完整（只剩 `objects/refs`），已用 GitHub 远程克隆恢复；当前 `ai-model-radar` 工作区与远程 `45d85ff` 内容一致，`git status` 干净。

## 总仓库归档（已完成）

- GitHub 空仓库 `dimax22/dsh-plugins` 已建立；本机克隆在 `C:\Users\LPS\Documents\deepseek-harness\default-workspace\dsh-plugins`。
- 已推送 root commit `33ff3ed39f1197e3579cc089eddd002a11a2170c`。目录：
  ```text
  dsh-plugins/
    README.md
    .gitignore
    docs/GitHub-sync-guide.md
    plugins/ai-model-radar/
      package.json
      cordis.patch.yml
      index.js
      client.js
      lib/ ...
      locale/ ...
      icon.svg
      README.md
  ```
- 当前 profile 依赖已切到总仓库子目录：
  ```json
  "@local/ai-model-radar": "git+https://github.com/dimax22/dsh-plugins.git#path:/plugins/ai-model-radar"
  ```
- 本机安装锁定到 `33ff3ed...` 的 `/plugins/ai-model-radar`，`node_modules/@local/ai-model-radar` 是来自总仓库的普通目录；插件管理应用成功，接口验证返回 11 个能力、891 行数据。
- 旧仓库 `dimax22/ai-model-radar` 只保留之前的提交历史，不再作为日常更新入口；今后请修改 `dsh-plugins/plugins/ai-model-radar/` 并推送到 `dsh-plugins`。

## 已在本机完成

- 已从 `chenlie84/dsh-sync-station` 的 `main`（commit `0686bfed5d42d142c5a2257739a9179639f7b1dc`，package 版本 1.0.0）安装到 `desktop` profile。
- 设置中已出现「同步站」入口；打开后显示红色错误：
  `这个 Harness 没有提供连接校验服务，同步功能已停用`。
- 原因：插件仍调用旧接口 `ctx.connection.requestRejection(req)`，而当前 DSH 的 `connection` 服务只有 `admit` / `createSharedFetchHandler` 等方法，没有 `requestRejection`。
- 尚未配置 GitHub 仓库或 token，这个插件当前不会上传任何数据。
- 附带问题：`sync_station` 工具的 `status` 返回中包含 `timeZone: undefined`，在 DSH 的工具输出校验里会报 `invalid output: value is not lossless JSON`。

## 同步站能同步什么

| 内容 | 是否同步 | 说明 |
| --- | --- | --- |
| 会话历史 | 是，默认开 | 同一会话日志按前缀比较，不合并分叉历史 |
| 工作区分组 | 是，默认开 | `storages/workspace.json` |
| Agent 预设 | 是，默认开 | `~/.dsh/.agent-presets/**` |
| 插件清单 | 是，默认开 | profile 的 `package.json` 和 `cordis.patch.yml` |
| 插件代码 | **否** | README 明确写“插件清单只是清单，不是代码” |
| `link:` / `file:` 本地插件 | **否** | 会被标记为 `localOnly`，从可移植清单里删除 |
| 定时同步 | 仅同步以上数据 | 不会 `git pull` 插件源码，也不会重装或热更新插件 |
| 自定义提示词、凭据、附件 | 可选，默认关 | 凭据开启后只上传本机加密的密文 |

修复前，`ai-model-radar` 在 profile 中是：

```text
"@local/ai-model-radar": "link:C:/Users/LPS/Documents/deepseek-harness/default-workspace/ai-model-radar"
```

当时即使同步站修好，它也会把 `ai-model-radar` 放到 `localOnly`，**不会**把代码带进 GitHub 仓库。现在已改成总仓库 GitHub 依赖，清单可以移植了；但插件本体代码仍由 GitHub 仓库负责，而不是由同步站同步。

## 推荐的可落地方案：两条同步线

### 1. 插件代码走 Git 仓库

`ai-model-radar` 已归档到 `dimax22/dsh-plugins` 的 `plugins/ai-model-radar/`，本机也已改为总仓库子目录安装。日常更新在本机执行：

```powershell
cd C:\Users\LPS\Documents\deepseek-harness\default-workspace\dsh-plugins
git add -A
git commit -m "Update ai-model-radar plugin"
git push origin main
```

其他设备安装一次（包含 `#` 的安装地址在 PowerShell 里必须加引号）：

```powershell
dsh plugin --profile desktop add 'github:dimax22/dsh-plugins#path:/plugins/ai-model-radar'
```

以后新增插件放在 `plugins/<插件名>/`，安装地址为 `github:dimax22/dsh-plugins#path:/plugins/<插件名>`。在浏览器里用 DSH 的 Plugins 安装界面填地址也可以。当前桌面机命令行里的 `dsh` 不在 PATH 时，直接使用 DSH 的插件管理界面即可。

### 2. 状态同步再考虑 dsh-sync-station

等它的 `requestRejection` 兼容问题修复后（或者使用经过你审查的兼容补丁），每台设备：

1. 在 DSH 中打开「设置 → 同步站」。
2. 先准备 GitHub OAuth App：GitHub → Settings → Developer settings → OAuth Apps → New OAuth App → 勾选 Enable Device Flow → 把 Client ID 填到同步站卡片；也可以设置 `GITHUB_TOKEN` 环境变量或执行 `gh auth login`。
3. 填私有仓库 `<你的账号>/dsh-vault`，不存在时用卡片创建；确认默认只开需要的分区（会话含隐私，凭据默认关闭）。
4. 点「预览差异」，确认后点「推送到仓库」。
5. 第二台设备安装同样版本，登录同一 GitHub 账号，填同一仓库，点「从仓库拉取」；可以打开「启动时自动拉取」。
6. 第二台设备上，插件本体仍需单独从各自的 GitHub 仓库安装一次（见上）。

同步站自身若可用，可设置“定时同步”（例如每天 02:00），但它同步的是会话、工作区、预设和清单，不是插件代码。

## 让其他设备自动获取插件代码更新

GitHub 推送本身不会自动更新另一台设备；需要在那台设备安排一个拉取动作。两种常见方式：

### Windows 计划任务（总仓库/克隆目录方式）

如果希望其他设备靠 `git pull` 自动拿到源码更新，先在那台设备把总仓库克隆到固定目录，并把插件从克隆目录安装：

```powershell
git clone https://github.com/dimax22/dsh-plugins.git C:\dsh-plugins
dsh plugin --profile desktop add C:\dsh-plugins\plugins\ai-model-radar
```

然后创建一个计划任务，定时执行：

```powershell
git -C C:\dsh-plugins pull --ff-only
```

需要时重启 DSH 以加载新的 Host 端代码。只改 `client.js` 且 DSH 的 HMR watcher 正在监视本地路径时，可能热更新；但涉及 `index.js` / `package.json` / 清单的改动，应重启或重新加载插件。

### GitHub 地址安装 + 手动更新

按 GitHub 地址安装会锁定到安装当时的 commit（当前本机 lockfile 锁定 `33ff3ed`）。实测在同一 profile 再次执行同一个 `dsh plugin --profile desktop add 'github:dimax22/dsh-plugins#path:/plugins/ai-model-radar'` 时，pnpm 仍复用 lockfile 里的旧 commit，不会自动前进到最新 `main`。要升级这种安装，需要显式移除再安装，或使用上一种克隆目录安装方式。不要用 GitHub 的 “Use this template” 或只复制 zip，否则之后无法 `git pull`。

### 注意

- `dsh-sync-station` 的定时器不能替代上面的 git pull，也不负责重装插件。
- GitHub Actions 可以帮你做测试/发布，但它运行在云端，不能直接更新你的其他设备。
- 如果把插件发布到 npm，仍需要在每台设备执行升级命令，并在 DSH 中重新加载；发布到 npm 不会自动推送到其他设备。
- 凭据、token、私钥不要提交到插件代码仓库。同步站的加密凭据也默认关闭。

## 最小行动清单

1. [已完成] `ai-model-radar` 已归档到总仓库 `dimax22/dsh-plugins` 的 `plugins/ai-model-radar/`，root commit `33ff3ed`。
2. [已完成] 当前设备已从总仓库子目录安装，旧本地 Junction 已清除，插件管理应用成功，接口验证通过（11 个能力、891 行）。
3. [待做] 其他设备安装 DSH 后执行 `dsh plugin --profile desktop add 'github:dimax22/dsh-plugins#path:/plugins/ai-model-radar'`（或克隆总仓库后从 `plugins/ai-model-radar` 安装）。
4. [待做] 要自动更新代码的设备：使用克隆目录安装方式，并建立定时 `git -C C:\dsh-plugins pull --ff-only` 任务，拉取后重启/重载 DSH。
5. [已完成] 总仓库 `dimax22/dsh-plugins` 已建立并推送；新插件放入 `plugins/<插件名>/`，安装地址为 `github:dimax22/dsh-plugins#path:/plugins/<插件名>`。
6. [可选，待做] `dsh-sync-station` 仅在兼容修复后用于会话、工作区、预设和插件清单的同步——不要把它当作插件代码同步器。
