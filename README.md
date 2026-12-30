# dimax22 的 DSH 插件仓库

这里集中维护我在 DeepSeek Harness 上开发的自研插件。每个插件放在 `plugins/<插件名>/` 下，有自己的 `package.json`、`cordis.patch.yml` 和文档。

## 插件目录

| 插件 | 目录 | 功能 | 数据来源 |
| --- | --- | --- | --- |
| **模型雷达 · AI Model Radar** | [`plugins/ai-model-radar`](plugins/ai-model-radar/) | 能力排行、成本-性能帕累托图、筛选、模糊搜索高亮、每日自动刷新 | BenchLeader 综合/分项榜单；Arena 视频榜 |

## 安装

### 本地一键卸载并重装全部自研插件（双击 .bat）

仓库根目录提供了 `reinstall-plugins.bat`，**直接双击即可运行**：自动扫描当前目录 `plugins/` 下所有含 `package.json` 的子文件夹（以后新增插件目录会自动识别，无需改脚本），先把每个插件用 `pnpm pack` 打包成 `.tgz` 放到 `.packs/` 下（全部打包成功才会卸载旧版本，避免删了装不上），然后按 `package.json` 的真实包名卸载旧版本，再以 `file:` 本地压缩包方式重装（真实复制文件到 `node_modules`，不是 `link:` 软链接）。只会动 `plugins/` 里的插件，不会碰第三方插件（如 `dsh-sync-station`）。

- 默认安装到 `desktop` profile；装到其它 profile 时在终端运行 `reinstall-plugins.bat web`。
- 打包/安装日志在 `.packs/reinstall.log`；跑完后窗口会停在结果页，按任意键关闭。
- 因为是实体复制安装，之后改了源码需要重新双击一次该 `.bat` 同步；跑完彻底退出并重新打开 DeepSeek Harness 生效。

### 从 GitHub 在线安装

在安装有 DSH CLI 的终端里（PowerShell 中安装地址要加引号，因为其中包含 `#`）：

```powershell
dsh plugin --profile desktop add 'github:dimax22/dsh-plugins#path:/plugins/ai-model-radar'
```

也可以把 `github:dimax22/dsh-plugins#path:/plugins/ai-model-radar` 填到 DSH 的 **Plugins → Add plugin**。首次安装后重启 DSH，左侧栏会出现「模型雷达」。

要求：DSH 0.3.0-rc.5 或兼容版本；插件没有运行时 npm 依赖，也没有构建步骤。

## 更新插件

本机开发时直接修改 `plugins/<插件名>/` 下的源码，然后提交并推送：

```powershell
git add -A
git commit -m "Update plugin"
git push origin main
```

其他设备更新时重新执行对应的 `dsh plugin ... add` 命令，或者把本仓库克隆到本地固定目录后 `git pull`，再重启/重载 DSH。GitHub 推送本身不会自动更新其他设备；自动拉取脚本和跨设备状态同步方案见 [docs/GitHub-sync-guide.md](docs/GitHub-sync-guide.md)。

## 添加新插件

1. 在 `plugins/` 下新建一个目录（目录名即插件标识），放入该插件的 `package.json`、`cordis.patch.yml`、宿主/客户端代码和 README。
2. 在插件 `package.json` 的 `repository.directory` 写入 `plugins/<插件名>`。
3. 把新插件加入上面的插件目录表。
4. 其他设备的安装地址为 `github:dimax22/dsh-plugins#path:/plugins/<插件名>`。

## 之前的独立仓库

`dimax22/ai-model-radar` 是最初的独立仓库，现在由本仓库 `plugins/ai-model-radar` 作为 Canonical 源码目录继续维护；旧的独立仓库仅保留之前的提交历史。

## 说明

- 这里只放自研插件的源码，不放入会话历史、凭据或 `node_modules`。
- 第三方插件（如 `dsh-sync-station`）直接从其上游仓库安装，不复制进本仓库。
- 日常开发请修改 `plugins/ai-model-radar/`，不要再改旧的 `ai-model-radar/` 目录。
