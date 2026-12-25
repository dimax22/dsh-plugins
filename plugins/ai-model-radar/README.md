# 模型雷达 · AI Model Radar

一个带左侧栏入口的 DeepSeek Harness 插件：把「谁最强、要花多少钱、哪一款最划算」放到同一页。主数据源是 **BenchLeader**，视频能力保留 **Arena（LMArena）** 榜单。

## 怎么用

1. 安装并启用 `@local/ai-model-radar` 后，左侧栏面板列表会出现 **模型雷达**（带「每日 / Daily」标记）。
2. 点击进入。页面会自动拉取 BenchLeader 当天数据与 Arena 视频榜；数据每天自动更新一次，右上角状态卡保留「更新于」与「立即刷新」，随时可手动取最新值。
3. **能力维度（单选）**：
   - BenchLeader：综合 Index、编程、智能体与工具、推理、数学、知识、指令遵循、多模态、长上下文。
   - Arena：文生视频、图生视频（BenchLeader 不覆盖视频生成）。
4. **模型范围（多选）**：全部、开源 / 开放权重、国产。同时选中开源和国产时取并集；选择「全部」会清空范围。
5. 悬停或键盘聚焦排行条、散点或「前沿速览」条目，可查看分数、Index 与误差范围、评测项数、推理强度、开放权重属性、国产/海外分类和混合标价。每个模型行带有「国产」「开源」徽标；图例用空心点表示开放权重、实心点表示闭源、菱形表示帕累托前沿。
6. 第二张图（成本-性能）上方有 **小搜索框**：支持不区分大小写、忽略标点空格的模糊匹配与子序列匹配，可按模型名、厂商、品牌中英文、推理强度等搜索。所有命中会 **同时高亮**（橙色光环 + 名称标签），未命中的点变淡；命中数为 0 时也会给出提示。搜索只影响高亮，不会隐藏图中其他点。
7. 成本图下方可展开 **有价模型数据表**（当前筛选与搜索同样生效），方便复制与无障碍访问。

## 两张图

- **能力排行**：BenchLeader Index 或分项得分，越高越好。综合看的是 BenchLeader Index；分项看的是 BenchLeader 同一标准化尺度上的分类得分（50 = 平均，15 = 1 个标准差）。多模态来自 BenchLeader 的 `multimodal` 分类。排行柱长按当前可见范围相对缩放，具体分数显示在右侧。视频维度使用 Arena 盲测 Elo。
- **成本-性能帕累托前沿（斩杀线）**：x 轴为混合标价 `(3 × 输入价 + 输出价) ÷ 4`，单位 USD / 1M tokens（直接采用 BenchLeader 的 `blended_usd_per_1m_tokens`）；y 轴为当前能力分数。只绘制有正数混合标价的模型；前沿上的点不被任何更便宜且不更弱的模型支配。

### 口径和数据来源

- **排名主来源**：[BenchLeader](https://www.benchleader.com) 的公开只读 MCP 接口 `get_leaderboard`。BenchLeader 每小时聚合独立公开基准并计算 Index / 分类分数 / 排名；它不自己运行模型。当前使用 `top 100` 个模型（每个分类不足 100 时取全部），本轮数据日为 2026-12-25、Index 版本 1.9。BenchLeader 的计算结果（Index、分类分数、排名）为 CC BY 4.0，页面底部和插件说明中已署名并链接到 [BenchLeader 排行榜](https://www.benchleader.com/leaderboard) 与 [方法说明](https://www.benchleader.com/methodology)。
- **价格**：BenchLeader 返回的混合标价（厂商公布的 list price 聚合）；价格不重新授权，仍属于原发布方。没有正数混合标价的模型不进入成本图。
- **视频来源**：[Arena 排行榜数据集的 Parquet 导出](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset)（Hugging Face，CC BY 4.0）中的 `text_to_video`、`image_to_video` 两张最新表。视频模型按条或按秒计费，没有统一 token 单价，所以视频维度只显示偏好排行，不进入成本前沿。
- **开源**：遵循 BenchLeader 的 `open_weights`（可下载权重）标记。
- **国产**：按 BenchLeader 的中国厂商名单判定（如 Alibaba、Moonshot AI、DeepSeek、Zhipu AI、Tencent、Xiaomi、MiniMax、ByteDance、StepFun、Baidu、Ant Group 等）。
- **新鲜度**：插件每天自动刷新一次；BenchLeader 本身每小时更新。右上角「立即刷新」始终可用，不受缓存有效期限制（客户端在请求进行中会禁用按钮避免重复提交）。数据刷新采用 partial-merge：个别分类失败时保留上一次成功快照，不会用一个残缺结果覆盖整张表。
- **评分不是绝对真理**：BenchLeader Index 是多个第三方基准的标准化聚合，不同分类的结果数和误差范围不同；请把榜单用于初筛，重要决策回到原始来源或自己的实测。

## 数据获取与缓存

- 浏览器只请求同源端点 `GET /api/ai-model-radar/leaderboard`；宿主端再向 BenchLeader MCP 发起 9 个分类的只读请求（综合 + 8 个分类，共 11 个能力含 2 个 Arena 视频表），并下载 2 个小 Parquet 文件。无 API Key。
- 宿主端内存缓存默认 86400 秒（一天）；普通请求在缓存有效期内直接返回。`?refresh=1` 会立即向两个公开来源重新取数，没有额外冷却时间。刷新失败且已有缓存时回退旧快照并标记，不会伪装成已同步。
- 浏览器在页面可见时检查最近一次快照的生成时间，满 24 小时才自动刷新；页面重新可见时也会检查；自动刷新失败后最多每 15 分钟重试一次，手动刷新不受限制。
- 不会读取你的模型供应商密钥，不写任何会话记录，也不发送你的本地数据。网络访问只用于 BenchLeader 和 Hugging Face。

## 配置

`cordis.patch.yml` 中可调：

```yaml
- insert:
    - id: ai-model-radar
      name: '@local/ai-model-radar'
      config:
        cacheTtlSeconds: 86400      # 30–604800，宿主快照缓存，默认一天
        autoRefreshSeconds: 86400   # 30–604800，浏览器自动刷新周期，默认一天
```

## 安装

推荐直接从总仓库安装：

```powershell
dsh plugin --profile desktop add 'github:dimax22/dsh-plugins#path:/plugins/ai-model-radar'
```

也可以在 DSH 的 **Plugins** → **Add plugin** 填入同一个地址；或者把本 `plugins/ai-model-radar` 目录作为本地 bundle 安装。首次安装后重启 DSH。要求运行版本支持 `dsh.client` Web 模块与 `sidebar.panellist`、`main` 插槽。本包没有构建步骤，也没有运行时 npm 依赖；Parquet 解析器 `hyparquet` 1.35.3（MIT）已随包放在 `lib/vendor/hyparquet` 并保留许可证与来源说明。

## 文件

| 文件 | 作用 |
| --- | --- |
| `index.js` | 宿主插件、路由、缓存与刷新控制 |
| `lib/data.js` | BenchLeader MCP / Arena 视频数据抓取、字段归一与帕累托计算 |
| `lib/vendor/hyparquet` | 随包分发的 MIT 许可 Parquet 解析器（含许可证与 NOTICE） |
| `client.js` | React 页面、筛选器、搜索高亮、SVG 图表和主题化样式 |
| `cordis.patch.yml` | 向 DSH 插入插件行 |
| `locale/en.json`, `locale/zh.json` | 插件管理器的标题与说明 |
| `icon.svg` | 原创雷达图标 |
