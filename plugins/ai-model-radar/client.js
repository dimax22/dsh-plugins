window.__ModuleLoader__.load({
  id: '@local/ai-model-radar',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useMemo, useRef, useCallback } = React;

    const NS = 'aiModelRadar';
    const ENDPOINT = '/api/ai-model-radar/leaderboard';
    const PREFS_KEY = 'dsh.ai-model-radar.prefs.v1';

    const CAPS = [
      { key: 'overall', group: 'language', icon: 'sparkles' },
      { key: 'coding', group: 'language', icon: 'code' },
      { key: 'agentic', group: 'language', icon: 'target' },
      { key: 'reasoning', group: 'language', icon: 'spark' },
      { key: 'math', group: 'language', icon: 'math' },
      { key: 'knowledge', group: 'language', icon: 'globe' },
      { key: 'instruction', group: 'language', icon: 'checklist' },
      { key: 'multimodal', group: 'vision', icon: 'eye' },
      { key: 'long_context', group: 'language', icon: 'layers' },
      { key: 'text_to_video', group: 'video', icon: 'video' },
      { key: 'image_to_video', group: 'video', icon: 'image' },
    ];
    const GROUPS = [
      { key: 'language', labelKey: 'group.language' },
      { key: 'vision', labelKey: 'group.vision' },
      { key: 'video', labelKey: 'group.video' },
    ];
    const SERIES = ['cn-closed', 'cn-open', 'global-open', 'global-closed'];

    const EN = {
      'sidebar.label': 'Model Radar',
      'sidebar.live': 'Daily',
      'brand.h1': 'Model Radar',
      'brand.tail': 'AI model intelligence',
      'brand.eyebrow': 'AI model intelligence · updated daily',
      'brand.description': 'One live view of frontier AI models — see who leads, what they cost, and where the real value frontier sits.',
      'hero.tag.benchleader': 'BenchLeader composite Index',
      'hero.tag.arena': 'Arena video preference Elo',
      'hero.tag.pricing': 'OpenRouter pricing',
      'hero.tag.auto': 'Auto-check every {n} min',
      'hero.tag.daily': 'Auto-updates once a day',
      'sync.label': 'Data synced',
      'sync.staleLabel': 'Stale snapshot',
      'sync.updated': 'Updated {time}',
      'sync.published': 'Data as of {date}',
      'sync.refresh': 'Refresh now',
      'sync.refreshing': 'Syncing…',
      'sync.auto': 'Checks upstream every {n} min',
      'sync.autoDaily': 'Automatically refreshes once a day · Refresh any time',
      'stat.models': 'Models tracked',
      'stat.capabilities': 'Capability views',
      'stat.rows': 'Ranked entries',
      'stat.priced': 'Models with pricing',
      'filter.capLabel': 'Capability',
      'filter.capHint': 'Single select',
      'filter.scopeLabel': 'Model scope',
      'filter.scopeHint': 'Multi-select · open + Chinese gives the union',
      'filter.result': '{n} models match',
      'filter.reset': 'Clear scope',
      'group.language': 'Language',
      'group.vision': 'Multimodal',
      'group.video': 'Video',
      'scope.all': 'All',
      'scope.open': 'Open weights',
      'scope.chinese': 'Chinese vendors',
      'badge.chinese': 'China',
      'badge.open': 'Open',
      'cap.overall': 'Overall',
      'cap.coding': 'Coding',
      'cap.math': 'Math',
      'cap.hard_prompts': 'Hard prompts',
      'cap.creative_writing': 'Creative writing',
      'cap.instruction_following': 'Instruction following',
      'cap.chinese': 'Chinese language',
      'cap.vision': 'Vision',
      'cap.text_to_video': 'Text to video',
      'cap.image_to_video': 'Image to video',
      'cap.overall.desc': 'BenchLeader Index — a standardized composite across independent public benchmarks',
      'cap.coding.desc': 'Standardized composite of independent coding benchmarks',
      'cap.agentic': 'Agentic & tools',
      'cap.agentic.desc': 'Tool use, terminal work and long-horizon agent tasks',
      'cap.reasoning': 'Reasoning',
      'cap.reasoning.desc': 'Hard reasoning across reasoning-heavy public benchmarks',
      'cap.math.desc': 'Standardized competition, olympiad and frontier-math scores',
      'cap.knowledge': 'Knowledge',
      'cap.knowledge.desc': 'Factual, professional and domain knowledge benchmarks',
      'cap.instruction': 'Instruction following',
      'cap.instruction.desc': 'Complex instruction, constraint and format following',
      'cap.multimodal': 'Multimodal',
      'cap.multimodal.desc': 'Vision-language and cross-modal understanding',
      'cap.long_context': 'Long context',
      'cap.long_context.desc': 'Long-document and extended-context tasks',
      'cap.hard_prompts.desc': 'Harder prompts that demand deeper reasoning',
      'cap.creative_writing.desc': 'Fiction, prose and expressive writing',
      'cap.instruction_following.desc': 'Following detailed instructions and constraints',
      'cap.chinese.desc': 'Chinese-language conversation quality',
      'cap.vision.desc': 'Image and document understanding',
      'cap.text_to_video.desc': 'Generating video from a text prompt',
      'cap.image_to_video.desc': 'Generating video from an image and prompt',
      'legend.label': 'Legend',
      'legend.cn-closed': 'China · proprietary',
      'legend.cn-open': 'China · open weights',
      'legend.global-open': 'Global · open weights',
      'legend.global-closed': 'Global · proprietary',
      'chart1.kicker': '01 / Capability ranking',
      'chart1.title': 'Capability ranking',
      'chart1.subtitle': 'Arena blind-test Elo · higher is better · top 100 of {total} ranked entries',
      'chart1.subtitleAll': 'Arena blind-test Elo · higher is better · all {total} ranked entries',
      'chart1.subtitleBenchLeaderIndex': 'BenchLeader Index v{version} · composite of independent public benchmarks · showing {shown} of {total} models',
      'chart1.subtitleBenchLeaderCategory': 'BenchLeader category score · 50 = average, 15 = 1 standard deviation · showing {shown} of {total} models',
      'chart1.axisNote': 'Bars use a relative Elo scale starting at {lo}',
      'chart1.showMore': 'Show {n} more',
      'chart1.showLess': 'Show less',
      'chart1.showing': 'Showing {shown} of {n}',
      'chart1.emptyTitle': 'No models in this slice',
      'chart1.emptyBody': 'Try clearing a scope filter or switching to another capability.',
      'chart1.reset': 'Show all models',
      'chart2.kicker': '02 / Cost × performance · Pareto frontier',
      'chart2.title': 'Cost-performance Pareto frontier',
      'chart2.subtitle': 'Every frontier point is the strongest choice at its price. Everything under the line is dominated.',
      'chart2.xLabel': 'Blended cost · USD / 1M tokens (3:1)',
      'chart2.yLabel': 'Current capability Elo',
      'chart2.yLabelIndex': 'BenchLeader Index',
      'chart2.yLabelCategory': 'BenchLeader category score',
      'chart2.frontier': 'Pareto frontier',
      'chart2.dominated': 'Dominated models',
      'chart2.hint': '↖ cheaper and stronger',
      'chart2.dominatedZone': 'dominated zone',
      'chart2.frontierCount': 'Frontier models',
      'chart2.ofPriced': '{n} priced models',
      'chart2.bestPerf': 'Quality ceiling',
      'chart2.lowestCost': 'Lowest-cost frontier',
      'chart2.picksKicker': 'Frontier picks',
      'chart2.picksTitle': 'Frontier at a glance',
      'chart2.picksSub': 'Strongest first · hover for details',
      'chart2.picksEmpty': 'No priced models in this view.',
      'chart2.searchLabel': 'Search priced models',
      'chart2.searchPlaceholder': 'Search models or vendors…',
      'chart2.searchHint': 'Fuzzy search · all matches highlight together',
      'chart2.searchCount': '{n} priced models matched',
      'chart2.searchEmpty': 'No plotted model matches this search',
      'chart2.searchClear': 'Clear search',
      'chart2.tableToggle': 'Show all {n} priced models as a table',
      'chart2.noPriceVideoTitle': 'Video models do not share one token price',
      'chart2.noPriceVideoBody': 'Text-to-video and image-to-video models are billed per clip or per second, so they are not plotted against token prices. Switch to a language or vision capability to see the cost-performance frontier.',
      'chart2.noPriceTitle': 'No comparable list prices in this slice',
      'chart2.noPriceBody': 'BenchLeader does not list a usable blended price for the models in this filtered slice. Clear the scope or try another capability.',
      'chart2.noPricingServiceTitle': 'Pricing source is temporarily unavailable',
      'chart2.noPricingServiceBody': 'OpenRouter pricing could not be loaded, so the cost axis cannot be built right now. Rankings are still live. Refresh again in a moment.',
      'chart2.viewOverall': 'View overall cost frontier',
      'chart2.clearFilters': 'Clear scope filters',
      'tooltip.rating': 'CURRENT ELO',
      'tooltip.ratingIndex': 'BENCHLEADER INDEX',
      'tooltip.ratingCategory': 'CATEGORY SCORE',
      'tooltip.rank': 'RANK',
      'tooltip.ci': '95% CI',
      'tooltip.votes': 'VOTES',
      'tooltip.index': 'INDEX ± 95% CI',
      'tooltip.results': 'BENCHMARK RESULTS',
      'tooltip.effort': 'EFFORT',
      'tooltip.license': 'License',
      'tooltip.input': 'Input / 1M',
      'tooltip.output': 'Output / 1M',
      'tooltip.blended': 'Blended / 1M',
      'tooltip.unpriced': 'No matched token price',
      'tooltip.frontier': 'Pareto frontier',
      'tooltip.costBasis': '3:1 input:output blend',
      'tooltip.open': 'Open weights',
      'tooltip.chinese': 'Chinese vendor',
      'table.model': 'Model',
      'table.score': 'Score',
      'table.elo': 'Elo',
      'table.blended': 'Blended / 1M',
      'table.input': 'Input / 1M',
      'table.output': 'Output / 1M',
      'table.license': 'License',
      'unit.index': 'Index',
      'unit.score': 'pts',
      'unit.elo': 'Elo',
      'warning.stale': 'Live refresh failed. Showing the last good snapshot.',
      'warning.partial': 'Some leaderboard views are temporarily unavailable: {caps}.',
      'warning.retainedCaps': 'These views could not refresh and are showing their last successful snapshot: {caps}.',
      'warning.noPricing': 'OpenRouter pricing is temporarily unavailable. Ranking data is still live; cost charts are hidden.',
      'footer.method1.title': 'How to read the rank',
      'footer.method1.body': 'BenchLeader Index standardizes independent public benchmark results so 50 is the average and 15 is one standard deviation, then averages across categories. The video tabs use Arena blind-test Elo. Higher is better; neither is an absolute truth.',
      'footer.method2.title': 'How cost is calculated',
      'footer.method2.body': 'Blended cost comes from BenchLeader list prices: (3 × input + output) ÷ 4, USD per million tokens. The cost chart plots the current capability slice; models without a positive blended list price are left out.',
      'footer.method3.title': 'Open weights and Chinese scope',
      'footer.method3.body': 'Open weights follows BenchLeader’s downloadable-weights flag. China-based means a developer on BenchLeader’s Chinese-vendor list (Alibaba, Moonshot AI, DeepSeek, Zhipu AI and others). Selecting both unions the two sets.',
      'footer.method4.title': 'Limits and refresh',
      'footer.method4.body': 'Each BenchLeader capability shows its top 100 models (all when fewer), and the two Arena video tabs show their latest full lists. BenchLeader refreshes hourly; this plugin refreshes automatically once a day, and Refresh now fetches fresh data at any time. Video models are excluded from the cost chart because they have no common token price.',
      'footer.sources': 'Sources',
      'footer.sourceBenchleader': 'BenchLeader · CC BY 4.0',
      'footer.sourceBenchleaderMethod': 'BenchLeader methodology',
      'footer.sourceArena': 'Arena video leaderboard',
      'footer.sourceDataset': 'Arena dataset · CC BY 4.0',
      'footer.sourcePricing': 'OpenRouter Models API',
      'footer.disclaimer': 'BenchLeader’s computed Index, category scores and ranks are © BenchLeader, licensed CC BY 4.0; list prices and underlying benchmark results remain under their publishers’ terms. Community data for research and comparison — verify critical decisions at the source.',
      'loading.title': 'Mapping the frontier…',
      'loading.body': 'Fetching the latest BenchLeader scores and Arena video leaderboards.',
      'error.title': 'Could not reach the data sources',
      'error.body': 'The radar needs a live connection to BenchLeader and Arena’s video dataset. Check the network, then try again.',
      'error.detail': 'Upstream detail: {detail}',
      'error.retry': 'Try again',
      'error.refreshFailed': 'The refresh did not complete. Existing data remains on screen.',
    };

    const ZH = {
      'sidebar.label': '模型雷达',
      'sidebar.live': '每日',
      'brand.h1': '模型雷达',
      'brand.tail': 'AI Model Radar',
      'brand.eyebrow': 'AI 模型情报 · 每日更新',
      'brand.description': '把最新模型放进同一张坐标系：谁在领先、要花多少钱、真正划算的前沿在哪里。',
      'hero.tag.benchleader': 'BenchLeader 综合指数',
      'hero.tag.arena': 'Arena 视频偏好 Elo',
      'hero.tag.pricing': 'OpenRouter 最新定价',
      'hero.tag.auto': '每 {n} 分钟自动检查',
      'hero.tag.daily': '每天自动更新',
      'sync.label': '数据已同步',
      'sync.staleLabel': '旧快照（更新失败）',
      'sync.updated': '更新于 {time}',
      'sync.published': '数据截至 {date}',
      'sync.refresh': '立即刷新',
      'sync.refreshing': '同步中…',
      'sync.auto': '每 {n} 分钟检查上游更新',
      'sync.autoDaily': '每天自动检查一次 · 可随时手动刷新',
      'stat.models': '覆盖模型',
      'stat.capabilities': '能力维度',
      'stat.rows': '榜单样本',
      'stat.priced': '匹配到公开定价',
      'filter.capLabel': '能力维度',
      'filter.capHint': '单选',
      'filter.scopeLabel': '模型范围',
      'filter.scopeHint': '可多选 · 同时选开源与国产时取并集',
      'filter.result': '{n} 个模型命中',
      'filter.reset': '清除范围',
      'group.language': '语言',
      'group.vision': '多模态',
      'group.video': '视频',
      'scope.all': '全部',
      'scope.open': '开源 / 开放权重',
      'scope.chinese': '国产',
      'badge.chinese': '国产',
      'badge.open': '开源',
      'cap.overall': '综合能力',
      'cap.coding': '编程能力',
      'cap.math': '数学推理',
      'cap.hard_prompts': '难题推理',
      'cap.creative_writing': '创意写作',
      'cap.instruction_following': '指令遵循',
      'cap.chinese': '中文能力',
      'cap.vision': '视觉理解',
      'cap.text_to_video': '文生视频',
      'cap.image_to_video': '图生视频',
      'cap.overall.desc': 'BenchLeader Index：跨多个独立公开基准的标准化综合得分',
      'cap.coding.desc': '多个独立编程基准的标准化聚合得分',
      'cap.agentic': '智能体与工具',
      'cap.agentic.desc': '工具调用、终端操作与长程智能体任务',
      'cap.reasoning': '推理能力',
      'cap.reasoning.desc': '独立公开基准中的高难度推理',
      'cap.math.desc': '数学竞赛、奥赛与前沿数学推理得分',
      'cap.knowledge': '知识能力',
      'cap.knowledge.desc': '事实知识、专业知识与学科评测',
      'cap.instruction': '指令遵循',
      'cap.instruction.desc': '复杂指令、约束与格式遵循',
      'cap.multimodal': '多模态理解',
      'cap.multimodal.desc': '图文与跨模态理解',
      'cap.long_context': '长上下文',
      'cap.long_context.desc': '长文档与超长上下文任务',
      'cap.hard_prompts.desc': '对推理深度要求更高的难题',
      'cap.creative_writing.desc': '小说、散文与表达性写作',
      'cap.instruction_following.desc': '遵循复杂指令与约束条件',
      'cap.chinese.desc': '中文语境下的对话质量',
      'cap.vision.desc': '图像与文档理解',
      'cap.text_to_video.desc': '从文本提示生成视频',
      'cap.image_to_video.desc': '从图像和提示生成视频',
      'legend.cn-closed': '国产 · 闭源',
      'legend.cn-open': '国产 · 开源',
      'legend.global-open': '海外 · 开源',
      'legend.global-closed': '海外 · 闭源',
      'legend.label': '图例',
      'chart1.kicker': '01 / 能力排行 · RANKING',
      'chart1.title': '能力排行',
      'chart1.subtitle': 'Arena 人类盲测 Elo · 越高越好 · 取自全榜 {total} 条中的前 100 条',
      'chart1.subtitleAll': 'Arena 人类盲测 Elo · 越高越好 · 收录全榜 {total} 条',
      'chart1.subtitleBenchLeaderIndex': 'BenchLeader Index v{version} · 多个独立公开基准的标准化聚合 · 展示 {shown} / {total} 个模型',
      'chart1.subtitleBenchLeaderCategory': 'BenchLeader 分项得分 · 50 = 平均，15 = 1 个标准差 · 展示 {shown} / {total} 个模型',
      'chart1.axisNote': '柱长按当前可见模型相对缩放 · 起点 {lo}',
      'chart1.showMore': '展开其余 {n} 个',
      'chart1.showLess': '收起列表',
      'chart1.showing': '已显示 {shown} / {n}',
      'chart1.emptyTitle': '这个切片里暂时没有模型',
      'chart1.emptyBody': '换一个能力维度，或清除模型范围筛选后再试。',
      'chart1.reset': '显示全部模型',
      'chart2.kicker': '02 / 斩杀线 · 成本 × 性能',
      'chart2.title': '成本-性能帕累托前沿',
      'chart2.subtitle': '前沿上的每个点，都是同价位里更强的选择；线下的模型都被支配。',
      'chart2.xLabel': '混合成本 · USD / 1M tokens（3:1）',
      'chart2.yLabel': '当前能力 Elo',
      'chart2.yLabelIndex': 'BenchLeader Index',
      'chart2.yLabelCategory': 'BenchLeader 分项得分',
      'chart2.frontier': '帕累托前沿',
      'chart2.dominated': '被支配模型',
      'chart2.hint': '↖ 更便宜、更强',
      'chart2.dominatedZone': '被支配区',
      'chart2.frontierCount': '前沿模型',
      'chart2.ofPriced': '{n} 个可比价模型',
      'chart2.bestPerf': '性能制高点',
      'chart2.lowestCost': '最低成本前沿',
      'chart2.picksKicker': 'FRONTIER PICKS',
      'chart2.picksTitle': '前沿速览',
      'chart2.picksSub': '按性能从高到低 · 悬停查看详情',
      'chart2.picksEmpty': '当前视角下没有可比较定价的模型。',
      'chart2.searchLabel': '搜索有价模型',
      'chart2.searchPlaceholder': '搜索模型或厂商…',
      'chart2.searchHint': '模糊搜索 · 多个命中同时高亮',
      'chart2.searchCount': '命中 {n} 个有价模型',
      'chart2.searchEmpty': '图中没有匹配的模型',
      'chart2.searchClear': '清除搜索',
      'chart2.tableToggle': '展开全部 {n} 个有价模型的数据表',
      'chart2.noPriceVideoTitle': '视频模型没有统一的 token 单价',
      'chart2.noPriceVideoBody': '文生视频和图生视频通常按条或按秒计费，无法与语言模型放到同一张 token 成本图上。切换到语言或视觉能力即可查看成本-性能前沿。',
      'chart2.noPriceTitle': '这个切片里没有可比较的标价',
      'chart2.noPriceBody': '当前筛选范围内的模型没有可用的 BenchLeader 混合标价。清除范围筛选，或换一个能力维度。',
      'chart2.noPricingServiceTitle': '定价源暂时不可用',
      'chart2.noPricingServiceBody': '未能加载 OpenRouter 定价，因此暂时无法绘制成本轴。排行仍是实时数据，请稍后点击刷新。',
      'chart2.viewOverall': '查看综合能力成本前沿',
      'chart2.clearFilters': '清除范围筛选',
      'tooltip.rating': '当前 Elo',
      'tooltip.ratingIndex': 'BENCHLEADER INDEX',
      'tooltip.ratingCategory': '分项得分',
      'tooltip.rank': '排名',
      'tooltip.ci': '95% 置信区间',
      'tooltip.votes': '投票数',
      'tooltip.index': 'INDEX ± 95% 区间',
      'tooltip.results': '评测项数',
      'tooltip.effort': '推理强度',
      'tooltip.license': '许可证',
      'tooltip.input': '输入 / 1M',
      'tooltip.output': '输出 / 1M',
      'tooltip.blended': '混合成本 / 1M',
      'tooltip.unpriced': '未匹配到 token 单价',
      'tooltip.frontier': '帕累托前沿',
      'tooltip.costBasis': '输入:输出 = 3:1',
      'tooltip.open': '开放权重',
      'tooltip.chinese': '国产厂商',
      'table.model': '模型',
      'table.score': '分数',
      'table.elo': 'Elo',
      'table.blended': '混合 / 1M',
      'table.input': '输入 / 1M',
      'table.output': '输出 / 1M',
      'table.license': '许可证',
      'unit.index': 'Index',
      'unit.score': '分',
      'unit.elo': 'Elo',
      'warning.stale': '实时更新失败，当前显示上一次成功获取的快照。',
      'warning.partial': '部分榜单暂时不可用：{caps}。',
      'warning.retainedCaps': '以下能力本次未刷新成功，仍显示上一次成功快照：{caps}。',
      'warning.noPricing': 'OpenRouter 定价暂时不可用，排行仍为实时数据，成本图表已隐藏。',
      'footer.method1.title': '排名怎么读',
      'footer.method1.body': 'BenchLeader Index 把独立公开基准的分数标准化后聚合：50 = 平均水平，15 = 1 个标准差；视频维度使用 Arena 人类盲测 Elo。越高越好，二者都不是绝对真理。',
      'footer.method2.title': '成本怎么算',
      'footer.method2.body': '混合成本直接取 BenchLeader 公开的标价：混合成本 =（3 × 输入价 + 输出价）÷ 4，单位 USD / 百万 tokens。成本图使用当前能力切片；缺少正数混合标价的模型不进入图中。',
      'footer.method3.title': '开源与国产口径',
      'footer.method3.body': '「开源」遵循 BenchLeader 的可下载权重标记；「国产」按其中国厂商名单（阿里、月之暗面、DeepSeek、智谱等）判定。同时选中时，显示两个集合的并集。',
      'footer.method4.title': '边界与更新',
      'footer.method4.body': '每个 BenchLeader 能力展示前 100 个模型（不足 100 时展示全部）；文生视频/图生视频使用 Arena 视频榜最新全量样本。BenchLeader 每小时更新；本插件每天自动刷新一次，点「立即刷新」可随时取最新值。视频没有统一 token 单价，不进入成本图。',
      'footer.sources': '数据来源',
      'footer.sourceBenchleader': 'BenchLeader 排行榜 · CC BY 4.0',
      'footer.sourceBenchleaderMethod': 'BenchLeader 方法说明',
      'footer.sourceArena': 'Arena 视频榜',
      'footer.sourceDataset': 'Arena 数据集 · CC BY 4.0',
      'footer.sourcePricing': 'OpenRouter Models API',
      'footer.disclaimer': 'BenchLeader 计算的 Index、分类得分与排名 © BenchLeader，以 CC BY 4.0 授权；标价及底层单项基准结果仍归原发布方。数据用于研究与选型参考，重要决策请回到原始来源核实。',
      'loading.title': '正在测绘能力前沿…',
      'loading.body': '正在获取最新 BenchLeader 指数、分类得分与 Arena 视频榜。',
      'error.title': '暂时连不上数据源',
      'error.body': '模型雷达需要连接 BenchLeader 与 Arena 视频数据集。请检查网络后重试。',
      'error.detail': '上游返回：{detail}',
      'error.retry': '重新连接',
      'error.refreshFailed': '本次刷新未完成，屏幕上的数据仍为上一次成功结果。',
    };

    const VENDORS = {
      openai: ['OpenAI', 'OpenAI'],
      anthropic: ['Anthropic', 'Anthropic'],
      google: ['Google', 'Google'],
      meta: ['Meta', 'Meta'],
      xai: ['xAI', 'xAI'],
      deepseek: ['DeepSeek', 'DeepSeek'],
      alibaba: ['Alibaba', '阿里云'],
      zai: ['Z.ai', '智谱'],
      zhipu: ['Z.ai', '智谱'],
      moonshot: ['Moonshot AI', '月之暗面'],
      minimax: ['MiniMax', 'MiniMax'],
      xiaomi: ['Xiaomi', '小米'],
      bytedance: ['ByteDance', '字节跳动'],
      tencent: ['Tencent', '腾讯'],
      baidu: ['Baidu', '百度'],
      stepfun: ['StepFun', '阶跃星辰'],
      kling: ['Kling', '可灵'],
      shengshu: ['Shengshu', '生数科技'],
      unisound: ['Unisound', '云知声'],
      mistral: ['Mistral AI', 'Mistral AI'],
      'microsoft-ai': ['Microsoft AI', '微软 AI'],
      amazon: ['Amazon', 'Amazon'],
      nvidia: ['NVIDIA', 'NVIDIA'],
      inclusionai: ['inclusionAI', 'inclusionAI'],
      'inclusion-ai': ['inclusionAI', 'inclusionAI'],
      thinky: ['Thinky', 'Thinky'],
      pruna: ['Pruna', 'Pruna'],
      lightricks: ['Lightricks', 'Lightricks'],
      luma: ['Luma AI', 'Luma AI'],
      'luma-ai': ['Luma AI', 'Luma AI'],
      runway: ['Runway', 'Runway'],
      pika: ['Pika', 'Pika'],
      bfl: ['Black Forest Labs', 'Black Forest Labs'],
      thinkingmachines: ['Thinking Machines', 'Thinking Machines'],
      reflection: ['Reflection', 'Reflection'],
      cohere: ['Cohere', 'Cohere'],
      inception: ['Inception', 'Inception'],
      writer: ['Writer', 'Writer'],
      ibm: ['IBM', 'IBM'],
      ai2: ['Ai2', 'Ai2'],
      marin: ['Marin', 'Marin'],
      microsoft: ['Microsoft', '微软'],
      ant: ['Ant Group', '蚂蚁集团'],
      chinamobile: ['China Mobile', '中国移动'],
      meituan: ['Meituan', '美团'],
      '01ai': ['01.AI', '零一万物'],
    };

    const CSS = `
.radar-root {
  --radar-bg: var(--dsw-alias-bg-base);
  --radar-bg-base: var(--dsw-alias-bg-base);
  --radar-card: var(--dsw-alias-bg-layer-1);
  --radar-card-2: var(--dsw-alias-bg-layer-2);
  --radar-overlay: var(--dsw-alias-bg-overlay);
  --radar-border: var(--dsw-alias-border-l1);
  --radar-border-strong: var(--dsw-alias-border-l2);
  --radar-text: var(--dsw-alias-label-primary);
  --radar-muted: var(--dsw-alias-label-secondary);
  --radar-brand: var(--dsw-alias-brand-primary);
  --radar-success: var(--dsw-alias-state-success-primary);
  --radar-warn: var(--dsw-alias-state-warn-primary);
  --radar-idle: var(--dsw-alias-state-idle-primary);
  --radar-error: var(--dsw-alias-state-error-primary);
  --radar-s-cn-closed: color-mix(in srgb, var(--radar-brand) 56%, var(--radar-success));
  --radar-s-cn-open: var(--radar-warn);
  --radar-s-global-open: var(--radar-success);
  --radar-s-global-closed: var(--radar-brand);
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 100%;
  overflow-x: hidden;
  overflow-y: auto;
  color: var(--radar-text);
  background:
    radial-gradient(1050px 400px at 6% -10%, color-mix(in srgb, var(--radar-brand) 16%, transparent), transparent 70%),
    radial-gradient(820px 400px at 100% -5%, color-mix(in srgb, var(--radar-success) 8%, transparent), transparent 70%),
    var(--radar-bg);
  scrollbar-gutter: stable;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
.radar-root * { box-sizing: border-box; }
.radar-root button { font-family: inherit; -webkit-tap-highlight-color: transparent; }
.radar-root a { font-family: inherit; }
.radar-root .series-cn-closed { --series-color: var(--radar-s-cn-closed); }
.radar-root .series-cn-open { --series-color: var(--radar-s-cn-open); }
.radar-root .series-global-open { --series-color: var(--radar-s-global-open); }
.radar-root .series-global-closed { --series-color: var(--radar-s-global-closed); }
.radar-root ::-webkit-scrollbar { width: 10px; height: 10px; }
.radar-root ::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--radar-muted) 24%, transparent); border-radius: 99px; border: 3px solid transparent; background-clip: padding-box; }
.radar-shell { width: 100%; max-width: 1460px; margin: 0 auto; padding: 26px 38px 56px; }

/* Hero */
.radar-hero { display: flex; align-items: flex-end; justify-content: space-between; gap: 28px; }
.radar-hero-copy { min-width: 0; flex: 1 1 auto; }
.radar-eyebrow { display: inline-flex; align-items: center; gap: 9px; padding: 5px 10px; border-radius: 999px; border: 1px solid color-mix(in srgb, var(--radar-brand) 22%, var(--radar-border)); background: color-mix(in srgb, var(--radar-brand) 8%, transparent); color: var(--radar-brand); font-size: 11px; font-weight: 700; letter-spacing: .025em; line-height: 1.2; }
.radar-live-dot { width: 7px; height: 7px; border-radius: 999px; background: var(--radar-success); box-shadow: 0 0 0 3px color-mix(in srgb, var(--radar-success) 16%, transparent); animation: radarPulse 2.6s ease-out infinite; flex: none; }
.radar-h1 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0; margin: 12px 0 0; font-size: clamp(38px, 4vw, 56px); line-height: 1; font-weight: 820; letter-spacing: -.045em; }
.radar-h1-main { color: var(--radar-text); }
.radar-h1-tail { position: relative; display: inline-block; margin-left: 17px; padding-left: 18px; font-size: .37em; line-height: 1.15; font-weight: 680; letter-spacing: .005em; color: var(--radar-brand); background: linear-gradient(100deg, var(--radar-brand), var(--radar-success)); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; white-space: nowrap; }
.radar-h1-tail::before { content: ''; position: absolute; left: 0; top: .18em; bottom: .08em; width: 1px; background: var(--radar-border-strong); }
.radar-lead { max-width: 650px; margin: 13px 0 0; font-size: 14px; line-height: 1.7; color: var(--radar-muted); }
.radar-hero-tags { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 12px; }
.radar-chip { display: inline-flex; align-items: center; gap: 6px; padding: 6px 10px; border: 1px solid var(--radar-border); border-radius: 999px; background: color-mix(in srgb, var(--radar-card) 86%, transparent); color: var(--radar-muted); font-size: 11px; font-weight: 620; line-height: 1.25; white-space: nowrap; }
.radar-chip svg { color: currentColor; }

.radar-sync-card { position: relative; flex: none; width: 332px; padding: 14px 15px 12px; border: 1px solid var(--radar-border); border-radius: 20px; background: linear-gradient(155deg, color-mix(in srgb, var(--radar-card) 95%, var(--radar-brand) 5%), var(--radar-card)); box-shadow: 0 18px 52px color-mix(in srgb, var(--radar-text) 9%, transparent); overflow: hidden; }
.radar-sync-card::before { content: ''; position: absolute; inset: 0 0 auto 0; height: 2px; background: linear-gradient(90deg, var(--radar-brand), var(--radar-success), transparent); opacity: .8; }
.radar-sync-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.radar-sync-status { display: flex; align-items: center; gap: 9px; min-width: 0; }
.radar-sync-pulse { width: 28px; height: 28px; display: grid; place-items: center; border-radius: 10px; background: color-mix(in srgb, var(--radar-success) 12%, transparent); flex: none; }
.radar-sync-pulse > span { width: 8px; height: 8px; border-radius: 999px; background: var(--radar-success); box-shadow: 0 0 0 4px color-mix(in srgb, var(--radar-success) 14%, transparent); }
.radar-sync-status strong { display: block; font-size: 12.5px; font-weight: 750; line-height: 1.3; }
.radar-sync-status div > span { display: block; margin-top: 2px; color: var(--radar-muted); font-size: 10.5px; line-height: 1.35; white-space: nowrap; }
.radar-refresh-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; flex: none; height: 34px; padding: 0 12px; border: 1px solid var(--radar-brand); border-radius: 10px; background: var(--radar-brand); color: var(--radar-bg-base); font-size: 11.5px; font-weight: 720; line-height: 1; white-space: nowrap; cursor: pointer; transition: transform .16s ease, filter .16s ease; }
.radar-refresh-btn:hover { filter: brightness(1.08); transform: translateY(-1px); }
.radar-refresh-btn:active { transform: translateY(0); }
.radar-refresh-btn:focus-visible { outline: 2px solid var(--radar-brand); outline-offset: 3px; }
.radar-refresh-btn:disabled { opacity: .64; cursor: default; transform: none; filter: none; }
.radar-spinner { width: 13px; height: 13px; border-radius: 50%; border: 2px solid color-mix(in srgb, currentColor 28%, transparent); border-top-color: currentColor; animation: radarSpin .75s linear infinite; flex: none; }
.radar-sync-foot { display: flex; flex-direction: column; gap: 4px; margin-top: 11px; padding-top: 10px; border-top: 1px dashed var(--radar-border); }
.radar-sync-card .radar-chip { padding: 0; border: none; background: transparent; font-size: 10.5px; }
.radar-sync-auto { padding-left: 2px; color: var(--radar-muted); font-size: 10.3px; line-height: 1.5; }
.radar-summary-line { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 10px; margin-top: 10px; color: var(--radar-muted); font-size: 11px; line-height: 1.5; }
.radar-summary-item { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
.radar-summary-item strong { color: var(--radar-text); font-weight: 770; font-variant-numeric: tabular-nums; }
.radar-summary-item svg { color: var(--radar-brand); opacity: .82; }
.radar-summary-sep { width: 1px; height: 11px; background: var(--radar-border-strong); opacity: .65; }
.radar-root.is-stale .radar-eyebrow { color: var(--radar-warn); border-color: color-mix(in srgb, var(--radar-warn) 32%, var(--radar-border)); background: color-mix(in srgb, var(--radar-warn) 10%, transparent); }
.radar-root.is-stale .radar-live-dot { background: var(--radar-warn); animation: none; box-shadow: 0 0 0 3px color-mix(in srgb, var(--radar-warn) 18%, transparent); }
.radar-root.is-stale .radar-sync-card::before { background: linear-gradient(90deg, var(--radar-warn), transparent); }
.radar-root.is-stale .radar-sync-pulse { background: color-mix(in srgb, var(--radar-warn) 12%, transparent); }
.radar-root.is-stale .radar-sync-pulse > span { background: var(--radar-warn); box-shadow: 0 0 0 4px color-mix(in srgb, var(--radar-warn) 16%, transparent); }

/* Summary stats */
.radar-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-top: 25px; }
.radar-stat { display: flex; align-items: center; gap: 12px; min-width: 0; padding: 14px 16px; border: 1px solid var(--radar-border); border-radius: 16px; background: color-mix(in srgb, var(--radar-card) 78%, transparent); box-shadow: inset 0 1px 0 color-mix(in srgb, var(--radar-text) 4%, transparent); }
.radar-stat-icon { width: 36px; height: 36px; flex: none; display: grid; place-items: center; border-radius: 11px; color: var(--radar-brand); background: color-mix(in srgb, var(--radar-brand) 11%, transparent); }
.radar-stat:nth-child(2) .radar-stat-icon { color: var(--radar-success); background: color-mix(in srgb, var(--radar-success) 11%, transparent); }
.radar-stat:nth-child(3) .radar-stat-icon { color: var(--radar-warn); background: color-mix(in srgb, var(--radar-warn) 11%, transparent); }
.radar-stat:nth-child(4) .radar-stat-icon { color: var(--radar-brand); background: color-mix(in srgb, var(--radar-brand) 9%, transparent); }
.radar-stat-copy { display: flex; flex-direction: column; min-width: 0; }
.radar-stat-copy strong { font-size: 23px; line-height: 1.15; font-weight: 800; letter-spacing: -.035em; font-variant-numeric: tabular-nums; }
.radar-stat-copy span { margin-top: 3px; color: var(--radar-muted); font-size: 11px; line-height: 1.4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* Warnings */
.radar-warnings { display: flex; flex-direction: column; gap: 7px; margin-top: 14px; }
.radar-warning { display: flex; align-items: flex-start; gap: 8px; padding: 10px 13px; border: 1px solid color-mix(in srgb, var(--radar-warn) 30%, transparent); border-radius: 12px; background: color-mix(in srgb, var(--radar-warn) 9%, transparent); font-size: 12px; line-height: 1.55; }
.radar-warning svg { color: var(--radar-warn); margin-top: 2px; }

/* Filters */
.radar-filter-card { position: sticky; top: 12px; z-index: 30; max-height: calc(100vh - 24px); overflow-y: auto; overscroll-behavior: contain; margin-top: 16px; padding: 14px 20px; border: 1px solid var(--radar-border); border-radius: 22px; background: var(--radar-card); box-shadow: 0 12px 36px color-mix(in srgb, var(--radar-text) 12%, transparent); }
.radar-filter-row { display: flex; align-items: flex-start; gap: 18px; }
.radar-filter-label { flex: 0 0 126px; display: flex; flex-direction: column; gap: 4px; padding-top: 5px; }
.radar-filter-title { font-size: 12.5px; font-weight: 760; letter-spacing: .005em; line-height: 1.3; }
.radar-filter-label small { color: var(--radar-muted); font-size: 10.3px; line-height: 1.5; }
.radar-cap-clusters { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 18px; min-width: 0; }
.radar-cap-cluster { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; }
.radar-cluster-label { margin-right: 1px; color: var(--radar-muted); font-size: 9.5px; font-weight: 760; letter-spacing: .09em; text-transform: uppercase; white-space: nowrap; }
.radar-pill, .radar-scope-pill { appearance: none; display: inline-flex; align-items: center; gap: 6px; padding: 7px 9px; border: 1px solid var(--radar-border); border-radius: 10px; background: color-mix(in srgb, var(--radar-card-2) 62%, transparent); color: var(--radar-text); font: inherit; font-size: 11.8px; font-weight: 620; line-height: 1; white-space: nowrap; cursor: pointer; transition: transform .16s ease, background .16s ease, border-color .16s ease, color .16s ease; }
.radar-pill:hover, .radar-scope-pill:hover { transform: translateY(-1px); border-color: color-mix(in srgb, var(--radar-brand) 38%, var(--radar-border)); background: color-mix(in srgb, var(--radar-brand) 6%, var(--radar-card-2)); }
.radar-pill:focus-visible, .radar-scope-pill:focus-visible { outline: 2px solid var(--radar-brand); outline-offset: 2px; }
.radar-pill.is-active, .radar-scope-pill.is-active { color: var(--radar-brand); background: color-mix(in srgb, var(--radar-brand) 13%, transparent); border-color: color-mix(in srgb, var(--radar-brand) 54%, var(--radar-border)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--radar-brand) 10%, transparent); }
.radar-filter-divider { height: 1px; margin: 10px 0; background: var(--radar-border); }
.radar-filter-row--scope { align-items: center; flex-wrap: wrap; }
.radar-scope-cluster { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.radar-scope-pill { padding: 8px 11px; font-size: 12px; border-radius: 11px; }
.radar-filter-spacer { flex: 1 1 18px; }
.radar-hit-count { color: var(--radar-muted); font-size: 11.3px; font-weight: 650; line-height: 1.4; white-space: nowrap; font-variant-numeric: tabular-nums; }
.radar-clear-btn { appearance: none; display: inline-flex; align-items: center; gap: 4px; padding: 6px 4px; border: none; border-radius: 7px; background: transparent; color: var(--radar-muted); font: inherit; font-size: 10.8px; font-weight: 650; cursor: pointer; }
.radar-clear-btn:hover { color: var(--radar-brand); }
.radar-clear-btn:focus-visible { outline: 2px solid var(--radar-brand); outline-offset: 2px; }

/* Card chrome */
.radar-card { position: relative; margin-top: 18px; padding: 20px 24px 20px; border: 1px solid var(--radar-border); border-radius: 24px; background: var(--radar-card); box-shadow: 0 20px 60px color-mix(in srgb, var(--radar-text) 8%, transparent); }
.radar-card::before { content: ''; position: absolute; left: 26px; top: -1px; width: 120px; height: 2px; border-radius: 99px; background: linear-gradient(90deg, var(--radar-brand), transparent); opacity: .9; pointer-events: none; }
.radar-pareto-card::before { width: 170px; background: linear-gradient(90deg, var(--radar-success), transparent); }
.radar-card-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 14px 18px; }
.radar-heading-wrap { display: flex; align-items: flex-start; gap: 13px; min-width: 0; }
.radar-step { flex: none; display: grid; place-items: center; width: 42px; height: 42px; border: 1px solid color-mix(in srgb, var(--radar-brand) 22%, transparent); border-radius: 13px; background: color-mix(in srgb, var(--radar-brand) 11%, transparent); color: var(--radar-brand); font-size: 12.5px; font-weight: 800; letter-spacing: .07em; }
.radar-pareto-card .radar-step { color: var(--radar-success); border-color: color-mix(in srgb, var(--radar-success) 22%, transparent); background: color-mix(in srgb, var(--radar-success) 11%, transparent); }
.radar-heading-copy { min-width: 0; }
.radar-kicker { padding-top: 1px; color: var(--radar-muted); font-size: 10px; font-weight: 760; letter-spacing: .09em; line-height: 1.5; text-transform: uppercase; }
.radar-h2 { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin: 7px 0 0; font-size: clamp(19px, 1.9vw, 24px); line-height: 1.2; font-weight: 790; letter-spacing: -.028em; }
.radar-h2-cap { display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px 5px 9px; border: 1px solid color-mix(in srgb, var(--radar-brand) 24%, transparent); border-radius: 999px; background: color-mix(in srgb, var(--radar-brand) 12%, transparent); color: var(--radar-brand); font-size: .52em; font-weight: 730; line-height: 1.25; letter-spacing: -.002em; }
.radar-h2-cap--pareto { color: var(--radar-success); border-color: color-mix(in srgb, var(--radar-success) 25%, transparent); background: color-mix(in srgb, var(--radar-success) 11%, transparent); }
.radar-card-sub { max-width: 800px; margin: 8px 0 0; color: var(--radar-muted); font-size: 12.3px; line-height: 1.65; }
.radar-head-side { display: flex; flex-direction: column; align-items: flex-end; gap: 7px; padding-top: 3px; }
.radar-card-tools { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 9px 18px; margin-top: 14px; padding-top: 11px; border-top: 1px solid var(--radar-border); }
.radar-card-tools--pareto { margin-top: 13px; }
.radar-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; }
.radar-legend-item { display: inline-flex; align-items: center; gap: 6px; color: var(--radar-muted); font-size: 10.8px; font-weight: 620; line-height: 1.4; white-space: nowrap; }
.radar-dot { width: 8px; height: 8px; flex: none; border-radius: 999px; background: var(--series-color); box-shadow: 0 0 0 3px color-mix(in srgb, var(--series-color) 15%, transparent); }
.radar-legend-diamond { width: 9px; height: 9px; margin: 0 2px; border-radius: 2px; background: var(--radar-brand); transform: rotate(45deg); box-shadow: 0 0 0 3px color-mix(in srgb, var(--radar-brand) 14%, transparent); }
.radar-legend-mini-dot { width: 8px; height: 8px; margin: 0 2px; border-radius: 999px; background: conic-gradient(var(--radar-s-cn-closed), var(--radar-s-cn-open), var(--radar-s-global-open), var(--radar-s-global-closed)); opacity: .55; }
.radar-tool-note { color: var(--radar-muted); font-size: 11px; line-height: 1.5; }
.radar-legend-item.is-open .radar-dot { width: 10px; height: 10px; background: transparent; border: 2px solid var(--series-color); box-shadow: none; }

/* Ranking bars */
.radar-bars { display: flex; flex-direction: column; gap: 2px; margin-top: 10px; }
.radar-bar-row { appearance: none; display: grid; grid-template-columns: 30px minmax(150px, 225px) minmax(120px, 1fr) 52px; align-items: center; gap: 12px; width: 100%; padding: 6px 10px; border: 1px solid transparent; border-radius: 12px; background: transparent; color: inherit; font: inherit; text-align: left; cursor: default; transition: background .16s ease, border-color .16s ease; }
.radar-bar-row:hover, .radar-bar-row:focus-visible { background: color-mix(in srgb, var(--series-color) 6%, transparent); border-color: color-mix(in srgb, var(--series-color) 20%, transparent); }
.radar-bar-row:focus-visible { outline: none; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--series-color) 28%, transparent); }
.radar-rank { display: grid; place-items: center; width: 26px; height: 26px; border: 1px solid var(--radar-border); border-radius: 9px; background: color-mix(in srgb, var(--radar-text) 5%, transparent); color: var(--radar-muted); font-size: 11px; font-weight: 750; line-height: 1; font-variant-numeric: tabular-nums; }
.radar-rank.is-top { color: var(--radar-brand); border-color: color-mix(in srgb, var(--radar-brand) 26%, var(--radar-border)); background: color-mix(in srgb, var(--radar-brand) 12%, transparent); }
.radar-model { display: flex; flex-direction: column; min-width: 0; }
.radar-model-line { display: flex; align-items: center; gap: 6px; min-width: 0; }
.radar-model-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 680; letter-spacing: -.004em; line-height: 1.4; }
.radar-variant { flex: none; max-width: 64px; padding: 1px 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; border: 1px solid var(--radar-border); border-radius: 5px; background: color-mix(in srgb, var(--radar-text) 6%, transparent); color: var(--radar-muted); font-size: 9.8px; font-weight: 650; line-height: 1.4; }
.radar-org { display: flex; align-items: center; gap: 4px; min-width: 0; margin-top: 2px; overflow: hidden; white-space: nowrap; color: var(--radar-muted); font-size: 11px; line-height: 1.35; }
.radar-org-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.radar-row-badge { flex: none; padding: 0 4px; border-radius: 4px; background: color-mix(in srgb, var(--radar-text) 7%, transparent); color: var(--radar-muted); font-size: 9.4px; font-weight: 650; line-height: 1.5; }
.radar-row-badge--open { color: var(--radar-success); background: color-mix(in srgb, var(--radar-success) 11%, transparent); }
.radar-bar-area { display: block; min-width: 0; }
.radar-bar-track { position: relative; display: block; width: 100%; height: 10px; overflow: hidden; border-radius: 999px; background: color-mix(in srgb, var(--radar-border) 50%, transparent); }
.radar-bar-fill { display: block; height: 100%; min-width: 6px; border-radius: 999px; background: linear-gradient(90deg, color-mix(in srgb, var(--series-color) 58%, var(--radar-card)), var(--series-color)); box-shadow: 0 0 18px color-mix(in srgb, var(--series-color) 22%, transparent); transition: width .55s cubic-bezier(.22, 1, .36, 1); }
.radar-score { color: var(--radar-text); text-align: right; font-size: 14px; font-weight: 770; line-height: 1.2; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.radar-axis-row { display: grid; grid-template-columns: 30px minmax(150px, 225px) minmax(120px, 1fr) 52px; align-items: center; gap: 12px; margin-top: 1px; padding: 2px 10px 0; }
.radar-axis { display: flex; justify-content: space-between; color: var(--radar-muted); font-size: 10px; line-height: 1.2; font-variant-numeric: tabular-nums; }
.radar-axis-spacer { display: block; }
.radar-more-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 7px 14px; margin-top: 12px; }
.radar-more-note { color: var(--radar-muted); font-size: 10.6px; }
.radar-ghost-btn, .radar-primary-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 8px 12px; border-radius: 10px; font: inherit; font-size: 11.8px; font-weight: 660; line-height: 1.2; cursor: pointer; transition: transform .16s ease, background .16s ease, border-color .16s ease, filter .16s ease; }
.radar-ghost-btn { color: var(--radar-text); border: 1px solid var(--radar-border); background: color-mix(in srgb, var(--radar-text) 4%, transparent); }
.radar-ghost-btn:hover { transform: translateY(-1px); border-color: color-mix(in srgb, var(--radar-brand) 32%, var(--radar-border)); background: color-mix(in srgb, var(--radar-brand) 8%, transparent); }
.radar-ghost-btn:focus-visible, .radar-primary-btn:focus-visible { outline: 2px solid var(--radar-brand); outline-offset: 2px; }
.radar-primary-btn { padding: 10px 14px; color: var(--radar-bg-base); border: 1px solid var(--radar-brand); background: var(--radar-brand); }
.radar-primary-btn:hover { transform: translateY(-1px); filter: brightness(1.07); }

/* Empty states */
.radar-empty { display: flex; flex-wrap: wrap; align-items: center; gap: 15px 16px; margin-top: 16px; padding: 23px 22px; border: 1px dashed var(--radar-border-strong); border-radius: 18px; background: color-mix(in srgb, var(--radar-card-2) 48%, transparent); }
.radar-empty-icon { display: grid; place-items: center; flex: none; width: 52px; height: 52px; border-radius: 15px; color: var(--radar-brand); background: color-mix(in srgb, var(--radar-brand) 10%, transparent); }
.radar-empty-copy { flex: 1 1 300px; min-width: 190px; }
.radar-empty-copy h3 { margin: 0; font-size: 15px; font-weight: 760; line-height: 1.4; }
.radar-empty-copy p { max-width: 700px; margin: 6px 0 0; color: var(--radar-muted); font-size: 12px; line-height: 1.72; }
.radar-empty-actions { display: flex; flex-wrap: wrap; gap: 8px; }

/* Pareto metrics and plot */
.radar-pareto-metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-top: 13px; }
.radar-metric { display: flex; flex-direction: column; gap: 4px; min-width: 0; padding: 11px 14px; border: 1px solid var(--radar-border); border-radius: 14px; background: color-mix(in srgb, var(--radar-card-2) 55%, transparent); }
.radar-metric-label { color: var(--radar-muted); font-size: 9.8px; font-weight: 740; line-height: 1.4; letter-spacing: .055em; text-transform: uppercase; }
.radar-metric-main { display: flex; flex-wrap: wrap; align-items: baseline; gap: 7px; }
.radar-metric-number { color: var(--radar-brand); font-size: 25px; font-weight: 820; line-height: 1; letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
.radar-metric-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 730; line-height: 1.45; }
.radar-metric-unit { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--radar-muted); font-size: 10.3px; line-height: 1.45; }
.radar-pareto-search-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-top: 12px; }
.radar-search-box { display: flex; align-items: center; gap: 7px; flex: 1 1 280px; max-width: 410px; min-height: 36px; padding: 0 10px; border: 1px solid var(--radar-border); border-radius: 11px; background: color-mix(in srgb, var(--radar-card-2) 65%, transparent); color: var(--radar-muted); transition: border-color .16s ease, box-shadow .16s ease, background .16s ease; }
.radar-search-box:focus-within { border-color: color-mix(in srgb, var(--radar-brand) 48%, var(--radar-border)); background: var(--radar-card); box-shadow: 0 0 0 3px color-mix(in srgb, var(--radar-brand) 10%, transparent); }
.radar-search-box > svg { flex: none; color: var(--radar-muted); }
.radar-search-input { flex: 1 1 auto; min-width: 0; padding: 8px 0; border: none; outline: none; background: transparent; color: var(--radar-text); font: inherit; font-size: 12px; line-height: 1.4; }
.radar-search-input::placeholder { color: var(--radar-muted); opacity: .82; }
.radar-search-input::-webkit-search-cancel-button, .radar-search-input::-webkit-search-decoration { -webkit-appearance: none; appearance: none; }
.radar-search-clear { appearance: none; display: grid; place-items: center; flex: none; width: 24px; height: 24px; border: none; border-radius: 7px; background: color-mix(in srgb, var(--radar-text) 6%, transparent); color: var(--radar-muted); cursor: pointer; }
.radar-search-clear:hover { color: var(--radar-text); background: color-mix(in srgb, var(--radar-text) 10%, transparent); }
.radar-search-clear:focus-visible { outline: 2px solid var(--radar-brand); outline-offset: 2px; }
.radar-search-status { color: var(--radar-muted); font-size: 11px; line-height: 1.5; }
.radar-pareto-layout { display: grid; grid-template-columns: minmax(0, 1fr) 265px; align-items: start; gap: 18px; margin-top: 10px; }
.radar-scatter-wrap { width: 100%; min-width: 0; }
.radar-scatter { display: block; width: 100%; height: auto; overflow: visible; }
.radar-grid-line { stroke: var(--radar-border); stroke-width: 1; opacity: .72; }
.radar-pareto-area { fill: url(#radarParetoArea); }
.radar-frontier-line { fill: none; stroke: var(--radar-brand); stroke-width: 2.25; stroke-linecap: round; stroke-linejoin: round; }
.radar-tick { fill: var(--radar-muted); font-size: 10.7px; font-variant-numeric: tabular-nums; }
.radar-axis-title { fill: var(--radar-muted); font-size: 10.8px; font-weight: 650; letter-spacing: .005em; }
.radar-plot-hint { fill: var(--radar-muted); font-size: 10.4px; font-weight: 620; opacity: .88; }
.radar-plot-zone-label { fill: var(--radar-muted); font-size: 10px; font-weight: 620; letter-spacing: .025em; opacity: .72; }
.radar-point { outline: none; cursor: pointer; }
.radar-hit-area { fill: transparent; pointer-events: all; }
.radar-point-halo { fill: color-mix(in srgb, var(--radar-warn) 12%, transparent); stroke: var(--radar-warn); stroke-width: 2.3; pointer-events: none; filter: drop-shadow(0 0 5px color-mix(in srgb, var(--radar-warn) 35%, transparent)); }
.radar-point-shape { fill: var(--series-color); stroke: var(--radar-card); stroke-width: 1.6; transition: stroke-width .15s ease, fill-opacity .15s ease, filter .15s ease; }
.radar-point-shape--dot { fill-opacity: .52; stroke-width: 1.2; }
.radar-point-shape.is-open { stroke-dasharray: 2.4 1.8; }
.radar-point.is-match .radar-point-shape { fill-opacity: 1; stroke: var(--radar-warn); stroke-width: 2.5; }
.radar-point.is-dimmed .radar-point-shape { opacity: .24; }
.radar-point:hover .radar-point-shape, .radar-point:focus-visible .radar-point-shape { fill-opacity: 1; stroke-width: 2.8; filter: drop-shadow(0 0 6px color-mix(in srgb, var(--series-color) 60%, transparent)); }
.radar-point-label { fill: var(--radar-text); stroke: var(--radar-card); stroke-width: 3.3px; stroke-linejoin: round; paint-order: stroke; font-size: 10.4px; font-weight: 690; pointer-events: none; }
.radar-point-label.is-match { font-size: 11px; font-weight: 800; }

/* Frontier picks */
.radar-pareto-side { min-width: 0; padding-left: 18px; border-left: 1px solid var(--radar-border); }
.radar-side-kicker { color: var(--radar-success); font-size: 9.6px; font-weight: 760; line-height: 1.5; letter-spacing: .1em; text-transform: uppercase; }
.radar-side-title { margin: 4px 0 0; font-size: 15px; font-weight: 780; line-height: 1.3; letter-spacing: -.018em; }
.radar-side-sub { margin: 4px 0 0; color: var(--radar-muted); font-size: 11px; line-height: 1.55; }
.radar-pick-list { display: flex; flex-direction: column; gap: 6px; margin-top: 11px; }
.radar-pick { appearance: none; display: grid; grid-template-columns: 22px minmax(0, 1fr) auto; align-items: center; gap: 7px; width: 100%; padding: 8px 9px; border: 1px solid transparent; border-radius: 12px; background: color-mix(in srgb, var(--radar-card-2) 56%, transparent); color: inherit; font: inherit; text-align: left; cursor: default; transition: transform .16s ease, border-color .16s ease, background .16s ease; }
.radar-pick:hover, .radar-pick:focus-visible { outline: none; transform: translateY(-1px); border-color: color-mix(in srgb, var(--series-color) 35%, var(--radar-border)); background: color-mix(in srgb, var(--series-color) 7%, var(--radar-card-2)); }
.radar-pick.is-match { border-color: color-mix(in srgb, var(--radar-warn) 52%, var(--radar-border)); background: color-mix(in srgb, var(--radar-warn) 10%, var(--radar-card-2)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--radar-warn) 16%, transparent); }
.radar-pick.is-dimmed { opacity: .44; }
.radar-pick-index { color: var(--series-color); font-size: 9.8px; font-weight: 800; line-height: 1.2; letter-spacing: .03em; font-variant-numeric: tabular-nums; }
.radar-pick-copy { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.radar-pick-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11.6px; font-weight: 690; line-height: 1.4; }
.radar-pick-org { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--radar-muted); font-size: 10.2px; line-height: 1.4; }
.radar-pick-value { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; white-space: nowrap; font-variant-numeric: tabular-nums; }
.radar-pick-value strong { font-size: 11.3px; font-weight: 760; line-height: 1.3; }
.radar-pick-value small { color: var(--radar-muted); font-size: 9.8px; line-height: 1.3; }
.radar-side-empty { margin: 11px 0 0; color: var(--radar-muted); font-size: 11px; line-height: 1.6; }
.radar-data-details { margin-top: 13px; padding-top: 10px; border-top: 1px dashed var(--radar-border); }
.radar-data-details summary { cursor: pointer; color: var(--radar-muted); font-size: 11.2px; font-weight: 660; line-height: 1.5; outline: none; }
.radar-data-details summary:hover { color: var(--radar-brand); }
.radar-data-details summary:focus-visible { outline: 2px solid var(--radar-brand); outline-offset: 3px; border-radius: 4px; }
.radar-data-details[open] summary { margin-bottom: 8px; }
.radar-data-table-wrap { max-width: 100%; overflow-x: auto; border: 1px solid var(--radar-border); border-radius: 12px; }
.radar-data-table { width: 100%; border-collapse: collapse; font-size: 11px; white-space: nowrap; }
.radar-data-table th { padding: 8px 10px; background: color-mix(in srgb, var(--radar-text) 4%, transparent); color: var(--radar-muted); font-size: 9.8px; font-weight: 730; line-height: 1.4; letter-spacing: .035em; text-align: right; text-transform: uppercase; }
.radar-data-table th:first-child, .radar-data-table td:first-child { text-align: left; }
.radar-data-table td { padding: 7px 10px; border-top: 1px solid var(--radar-border); text-align: right; font-variant-numeric: tabular-nums; }
.radar-data-table .radar-table-model { min-width: 180px; font-weight: 660; white-space: normal; }
.radar-table-scope { display: block; margin-top: 1px; color: var(--radar-muted); font-size: 9.8px; font-weight: 500; }
.radar-data-table tr.is-match td { background: color-mix(in srgb, var(--radar-warn) 10%, transparent); }
.radar-data-table tr.is-dimmed td { opacity: .45; }

/* Tooltip */
.radar-tooltip { position: absolute; z-index: 50; width: 310px; max-width: calc(100% - 16px); padding: 13px 13px 10px; border: 1px solid var(--radar-border-strong); border-top: 2px solid var(--series-color); border-radius: 16px; background: var(--radar-overlay); color: var(--radar-text); box-shadow: 0 22px 58px color-mix(in srgb, var(--radar-text) 20%, transparent); pointer-events: none; animation: radarTipIn .14s ease-out; }
.radar-tip-head { display: flex; align-items: center; gap: 9px; }
.radar-mono { display: grid; place-items: center; flex: none; width: 36px; height: 36px; border: 1px solid color-mix(in srgb, var(--series-color) 30%, transparent); border-radius: 11px; background: color-mix(in srgb, var(--series-color) 15%, var(--radar-card)); color: var(--series-color); font-size: 9.5px; font-weight: 830; line-height: 1; letter-spacing: .04em; }
.radar-tip-name-wrap { min-width: 0; }
.radar-tip-name { font-size: 13.8px; font-weight: 780; line-height: 1.34; overflow-wrap: anywhere; }
.radar-tip-org { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 5px; margin-top: 2px; color: var(--radar-muted); font-size: 10.5px; line-height: 1.4; }
.radar-tip-variant { display: inline-block; padding: 1px 6px; border-radius: 999px; background: color-mix(in srgb, var(--radar-text) 8%, transparent); color: var(--radar-text); font-size: 9.4px; font-weight: 620; }
.radar-tip-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 10px; }
.radar-tag { display: inline-flex; align-items: center; gap: 4px; padding: 4px 6px; border-radius: 7px; background: color-mix(in srgb, var(--radar-text) 6%, transparent); color: var(--radar-muted); font-size: 10px; font-weight: 650; line-height: 1.1; }
.radar-tag--accent { color: var(--radar-brand); background: color-mix(in srgb, var(--radar-brand) 11%, transparent); }
.radar-tip-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; margin-top: 9px; }
.radar-tip-metric { display: flex; flex-direction: column; gap: 3px; min-width: 0; padding: 7px 8px; border-radius: 10px; background: color-mix(in srgb, var(--radar-text) 5%, transparent); }
.radar-tip-label { color: var(--radar-muted); font-size: 9.5px; font-weight: 720; line-height: 1.2; letter-spacing: .05em; text-transform: uppercase; }
.radar-tip-value { font-size: 13.2px; font-weight: 780; line-height: 1.3; font-variant-numeric: tabular-nums; }
.radar-tip-value--small { font-size: 11.8px; }
.radar-tip-value small { color: var(--radar-muted); font-size: 9.8px; font-weight: 540; }
.radar-tip-price { margin-top: 7px; padding: 7px 9px; border: 1px solid color-mix(in srgb, var(--series-color) 18%, transparent); border-radius: 11px; background: color-mix(in srgb, var(--series-color) 8%, transparent); }
.radar-tip-price-row { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; color: var(--radar-muted); font-size: 11.2px; line-height: 1.85; }
.radar-tip-price-row strong { color: var(--radar-text); font-size: 11.8px; font-weight: 760; font-variant-numeric: tabular-nums; white-space: nowrap; }
.radar-tip-price-row--accent { margin-top: 4px; padding-top: 6px; border-top: 1px dashed color-mix(in srgb, var(--series-color) 26%, transparent); color: var(--radar-text); font-weight: 650; }
.radar-tip-price-row--accent strong { color: var(--radar-brand); font-size: 12px; }
.radar-tip-unpriced { margin-top: 7px; padding: 8px 9px; border-radius: 10px; background: color-mix(in srgb, var(--radar-text) 5%, transparent); color: var(--radar-muted); font-size: 10.6px; line-height: 1.5; }
.radar-tip-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 5px; margin-top: 8px; color: var(--radar-muted); font-size: 10px; line-height: 1.5; }
.radar-tip-license { color: var(--radar-text); font-weight: 640; }
.radar-tip-id { flex-basis: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 9.5px; opacity: .82; }

/* Method cards and sources */
.radar-method-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-top: 20px; }
.radar-method { padding: 14px 15px; border: 1px solid var(--radar-border); border-radius: 16px; background: color-mix(in srgb, var(--radar-card) 76%, transparent); }
.radar-method-head { display: flex; align-items: center; gap: 7px; color: var(--radar-text); }
.radar-method-icon { display: grid; place-items: center; flex: none; color: var(--radar-brand); }
.radar-method:nth-child(2) .radar-method-icon { color: var(--radar-success); }
.radar-method:nth-child(3) .radar-method-icon { color: var(--radar-warn); }
.radar-method:nth-child(4) .radar-method-icon { color: var(--radar-muted); }
.radar-method h3 { margin: 0; font-size: 11.8px; font-weight: 750; line-height: 1.35; }
.radar-method p { margin: 7px 0 0; color: var(--radar-muted); font-size: 10.9px; line-height: 1.72; }
.radar-footer { margin-top: 19px; padding: 16px 4px 0; border-top: 1px solid var(--radar-border); }
.radar-source-links { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; color: var(--radar-muted); font-size: 10.8px; line-height: 1.5; }
.radar-source-label { color: var(--radar-text); font-weight: 750; letter-spacing: .015em; }
.radar-source-links a { display: inline-flex; align-items: center; gap: 4px; color: var(--radar-muted); text-decoration: none; border-bottom: 1px solid transparent; }
.radar-source-links a:hover { color: var(--radar-brand); border-bottom-color: color-mix(in srgb, var(--radar-brand) 45%, transparent); }
.radar-source-links a:focus-visible { outline: 2px solid var(--radar-brand); outline-offset: 3px; border-radius: 3px; }
.radar-disclaimer { margin: 10px 0 0; color: var(--radar-muted); font-size: 10.2px; line-height: 1.65; }

/* Loading and fatal states */
.radar-state-shell { min-height: 100%; max-width: 1100px; display: flex; flex-direction: column; justify-content: center; }
.radar-state-brand { display: flex; align-items: center; gap: 10px; margin-bottom: 18px; }
.radar-state-brand strong { display: block; margin-top: 1px; font-size: 17px; font-weight: 790; line-height: 1.25; letter-spacing: -.02em; }
.radar-state-eyebrow { display: block; color: var(--radar-muted); font-size: 9.3px; font-weight: 760; line-height: 1.4; letter-spacing: .12em; }
.radar-loading-card { display: flex; flex-wrap: wrap; align-items: center; gap: 22px; padding: 24px 26px; border: 1px solid var(--radar-border); border-radius: 22px; background: var(--radar-card); box-shadow: 0 16px 48px color-mix(in srgb, var(--radar-text) 7%, transparent); }
.radar-loading-copy { flex: 1 1 300px; min-width: 0; }
.radar-loading-title { margin: 0; font-size: 24px; font-weight: 790; line-height: 1.25; letter-spacing: -.027em; }
.radar-loading-copy p { margin: 8px 0 0; color: var(--radar-muted); font-size: 12.5px; line-height: 1.7; }
.radar-loading-dots { display: flex; gap: 5px; margin-top: 14px; }
.radar-loading-dots span { width: 6px; height: 6px; border-radius: 50%; background: var(--radar-brand); animation: radarBounce 1.15s ease-in-out infinite; }
.radar-loading-dots span:nth-child(2) { background: var(--radar-success); animation-delay: .14s; }
.radar-loading-dots span:nth-child(3) { background: var(--radar-warn); animation-delay: .28s; }
.radar-orbit { position: relative; flex: none; width: 92px; height: 92px; border-radius: 50%; background: radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--radar-brand) 10%, transparent), transparent 70%); }
.radar-orbit-ring { position: absolute; left: 50%; top: 50%; border: 1px solid color-mix(in srgb, var(--radar-brand) 28%, transparent); border-radius: 50%; transform: translate(-50%, -50%); }
.radar-orbit-ring--1 { width: 86px; height: 86px; }
.radar-orbit-ring--2 { width: 60px; height: 60px; border-color: color-mix(in srgb, var(--radar-brand) 38%, transparent); }
.radar-orbit-ring--3 { width: 32px; height: 32px; border-color: color-mix(in srgb, var(--radar-brand) 50%, transparent); }
.radar-orbit-sweep { position: absolute; inset: 6px; border-radius: 50%; background: conic-gradient(from 0deg, transparent 0deg, transparent 248deg, color-mix(in srgb, var(--radar-brand) 28%, transparent) 332deg, var(--radar-brand) 360deg); animation: radarSpin 2.8s linear infinite; -webkit-mask-image: radial-gradient(circle, transparent 0 16%, #000 17%); mask-image: radial-gradient(circle, transparent 0 16%, #000 17%); }
.radar-orbit-dot { position: absolute; border-radius: 50%; }
.radar-orbit-dot--1 { top: 15px; right: 18px; width: 7px; height: 7px; background: var(--radar-warn); box-shadow: 0 0 0 4px color-mix(in srgb, var(--radar-warn) 16%, transparent); }
.radar-orbit-dot--2 { bottom: 18px; right: 26px; width: 5px; height: 5px; background: var(--radar-success); }
.radar-loading-grid { display: flex; flex-direction: column; gap: 12px; margin-top: 18px; }
.radar-skeleton { border: 1px solid var(--radar-border); border-radius: 22px; background: linear-gradient(110deg, color-mix(in srgb, var(--radar-card) 92%, transparent) 25%, color-mix(in srgb, var(--radar-card-2) 88%, transparent) 40%, color-mix(in srgb, var(--radar-card) 92%, transparent) 55%); background-size: 250% 100%; animation: radarShimmer 1.8s linear infinite; opacity: .84; }
.radar-skeleton--filter { height: 94px; }
.radar-skeleton--chart { height: 270px; }
.radar-skeleton--tall { height: 350px; }
.radar-error-card { display: flex; flex-direction: column; align-items: flex-start; max-width: 660px; padding: 28px; border: 1px solid var(--radar-border); border-radius: 22px; background: var(--radar-card); box-shadow: 0 16px 48px color-mix(in srgb, var(--radar-text) 7%, transparent); }
.radar-error-icon { display: grid; place-items: center; width: 54px; height: 54px; margin-bottom: 11px; border-radius: 15px; color: var(--radar-error); background: color-mix(in srgb, var(--radar-error) 11%, transparent); }
.radar-error-card h1 { margin: 0; font-size: 24px; font-weight: 790; line-height: 1.3; letter-spacing: -.025em; }
.radar-error-card > p { margin: 8px 0 0; color: var(--radar-muted); font-size: 13px; line-height: 1.7; }
.radar-error-detail { max-width: 100%; margin-top: 10px; padding: 9px 11px; border: 1px solid var(--radar-border); border-radius: 9px; background: color-mix(in srgb, var(--radar-text) 4%, transparent); color: var(--radar-muted); font-size: 10.8px; line-height: 1.6; overflow-wrap: anywhere; }
.radar-error-card .radar-primary-btn { margin-top: 16px; }

@keyframes radarSpin { to { transform: rotate(360deg); } }
@keyframes radarPulse { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--radar-success) 38%, transparent); } 70% { box-shadow: 0 0 0 7px transparent; } 100% { box-shadow: 0 0 0 0 transparent; } }
@keyframes radarBounce { 0%, 100% { transform: translateY(0); opacity: .42; } 50% { transform: translateY(-4px); opacity: 1; } }
@keyframes radarShimmer { to { background-position: -250% 0; } }
@keyframes radarTipIn { from { opacity: 0; } to { opacity: 1; } }

@media (max-width: 1180px) {
  .radar-pareto-layout { grid-template-columns: 1fr; gap: 12px; }
  .radar-pareto-side { padding-left: 0; padding-top: 13px; border-left: none; border-top: 1px solid var(--radar-border); }
  .radar-pick-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 1040px) {
  .radar-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .radar-method-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .radar-hero { align-items: flex-start; gap: 20px; }
  .radar-sync-card { width: 308px; }
}
@media (max-width: 880px) {
  .radar-shell { padding: 24px 22px 48px; }
  .radar-hero { flex-direction: column; align-items: stretch; }
  .radar-sync-card { width: 100%; }
  .radar-filter-row { flex-direction: column; align-items: stretch; gap: 9px; }
  .radar-filter-label { flex: none; flex-direction: row; flex-wrap: wrap; align-items: baseline; gap: 3px 8px; width: 100%; padding-top: 0; }
  .radar-filter-row--scope { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 9px 10px; }
  .radar-filter-row--scope .radar-filter-label { width: 100%; }
  .radar-filter-spacer { display: none; }
  .radar-filter-row--scope .radar-hit-count { margin-left: auto; }
  .radar-cap-clusters { gap: 8px 13px; }
  .radar-head-side { flex-direction: row; align-items: flex-start; }
}
@media (max-width: 720px) {
  .radar-shell { padding: 16px 14px 44px; }
  .radar-h1 { font-size: 36px; margin-top: 11px; }
  .radar-h1-tail { margin-left: 12px; padding-left: 13px; }
  .radar-lead { margin-top: 12px; font-size: 13.5px; }
  .radar-hero-tags { gap: 6px; margin-top: 12px; }
  .radar-chip { padding: 5px 8px; font-size: 10.4px; white-space: normal; }
  .radar-summary-line { gap: 5px 8px; margin-top: 9px; font-size: 10.5px; }
  .radar-stats { gap: 9px; margin-top: 18px; }
  .radar-stat { padding: 11px 12px; gap: 9px; border-radius: 13px; }
  .radar-stat-icon { width: 31px; height: 31px; border-radius: 9px; }
  .radar-stat-copy strong { font-size: 20px; }
  .radar-stat-copy span { font-size: 10.2px; white-space: normal; }
  .radar-filter-card { margin-top: 16px; padding: 14px 14px; border-radius: 18px; }
  .radar-filter-divider { margin: 9px 0; }
  .radar-pill { padding: 7px 8px; font-size: 11.2px; gap: 5px; }
  .radar-scope-pill { padding: 8px 10px; font-size: 11.3px; gap: 5px; }
  .radar-cluster-label { font-size: 9px; }
  .radar-card { margin-top: 16px; padding: 18px 15px 16px; border-radius: 20px; }
  .radar-card::before { left: 18px; }
  .radar-heading-wrap { gap: 10px; }
  .radar-step { width: 40px; height: 40px; border-radius: 12px; font-size: 11.5px; }
  .radar-kicker { font-size: 9.2px; }
  .radar-h2 { font-size: 20px; gap: 6px 9px; margin-top: 6px; }
  .radar-card-sub { font-size: 11.8px; margin-top: 7px; }
  .radar-head-side { padding-top: 0; }
  .radar-card-tools { margin-top: 14px; padding-top: 11px; align-items: flex-start; flex-direction: column; gap: 7px; }
  .radar-legend { gap: 7px 12px; }
  .radar-legend-item { font-size: 10.2px; }
  .radar-bar-row { grid-template-columns: 28px minmax(0, 1fr) auto; grid-template-areas: "rank model score" "rank bar bar"; gap: 7px 9px; padding: 8px 7px; }
  .radar-rank { grid-area: rank; align-self: start; margin-top: 1px; }
  .radar-model { grid-area: model; }
  .radar-bar-area { grid-area: bar; }
  .radar-score { grid-area: score; align-self: start; font-size: 13px; }
  .radar-axis-row { grid-template-columns: 28px minmax(0, 1fr); gap: 0 9px; padding: 0 7px; }
  .radar-axis-spacer { display: none; }
  .radar-axis-row .radar-axis-spacer:first-child { display: block; }
  .radar-axis { grid-column: 2 / -1; width: 100%; }
  .radar-pareto-metrics { grid-template-columns: 1fr; gap: 7px; }
  .radar-search-box { flex-basis: 100%; max-width: none; }
  .radar-search-status { flex-basis: 100%; }
  .radar-metric { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: baseline; column-gap: 10px; row-gap: 2px; padding: 9px 11px; }
  .radar-metric-label { grid-column: 1 / -1; }
  .radar-metric-main { display: contents; }
  .radar-metric-number { grid-column: 1; }
  .radar-metric-name { grid-column: 1 / -1; }
  .radar-metric-unit { grid-column: 2; }
  .radar-metric-main + .radar-metric-unit { grid-column: 2; }
  .radar-empty { padding: 18px 15px; gap: 12px; }
  .radar-empty-icon { width: 44px; height: 44px; border-radius: 13px; }
  .radar-empty-copy { flex-basis: 210px; }
  .radar-empty-copy h3 { font-size: 14px; }
  .radar-empty-copy p { font-size: 11.5px; }
  .radar-pick-list { grid-template-columns: 1fr; }
  .radar-tooltip { padding: 12px 12px 9px; }
  .radar-method-grid { grid-template-columns: 1fr; gap: 9px; }
  .radar-method { padding: 12px 13px; }
  .radar-method p { font-size: 11px; }
  .radar-footer { padding-top: 13px; }
  .radar-loading-card, .radar-error-card { padding: 21px 18px; }
  .radar-loading-title, .radar-error-card h1 { font-size: 21px; }
}
@media (max-width: 520px) {
  .radar-sync-top { flex-wrap: wrap; align-items: flex-start; }
  .radar-refresh-btn { height: 32px; margin-left: 37px; }
  .radar-h1 { font-size: 33px; }
  .radar-h1-tail { display: block; flex-basis: 100%; margin: 10px 0 0; padding-left: 0; font-size: .41em; line-height: 1.2; }
  .radar-h1-tail::before { display: none; }
  .radar-empty { flex-direction: column; align-items: flex-start; }
  .radar-empty-copy { flex-basis: auto; min-width: 0; }
  .radar-source-links { align-items: flex-start; gap: 7px 12px; }
  .radar-state-brand { margin-bottom: 14px; }
}
@media (max-width: 390px) {
  .radar-shell { padding-left: 11px; padding-right: 11px; }
  .radar-stats { gap: 7px; }
  .radar-stat { padding: 9px 8px; gap: 7px; }
  .radar-stat-icon { width: 27px; height: 27px; border-radius: 8px; }
  .radar-stat-icon svg { width: 15px; height: 15px; }
  .radar-stat-copy strong { font-size: 18px; }
  .radar-stat-copy span { font-size: 9.5px; }
  .radar-card { padding-left: 12px; padding-right: 12px; }
  .radar-filter-card { padding-left: 11px; padding-right: 11px; }
  .radar-step { width: 36px; height: 36px; }
  .radar-kicker { font-size: 9.2px; letter-spacing: .05em; }
  .radar-h2 { font-size: 18px; }
}
@media (pointer: coarse) {
  .radar-pill, .radar-scope-pill { min-height: 42px; padding-left: 12px; padding-right: 12px; }
  .radar-refresh-btn { height: 42px; }
  .radar-ghost-btn, .radar-primary-btn { min-height: 40px; }
  .radar-clear-btn { min-height: 36px; padding-left: 8px; padding-right: 8px; }
  .radar-data-details summary { padding-top: 7px; padding-bottom: 7px; }
  .radar-search-box { min-height: 42px; }
}
@media (prefers-reduced-motion: reduce) {
  .radar-root *, .radar-root *::before, .radar-root *::after {
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
}
`;

    function readPrefs() {
      try {
        const raw = window.localStorage.getItem(PREFS_KEY);
        if (!raw) return { cap: 'overall', filters: [] };
        const parsed = JSON.parse(raw);
        const cap = CAPS.some((item) => item.key === parsed.cap) ? parsed.cap : 'overall';
        const filters = Array.isArray(parsed.filters)
          ? parsed.filters.filter((value) => value === 'open' || value === 'chinese')
          : [];
        return { cap, filters };
      } catch {
        return { cap: 'overall', filters: [] };
      }
    }

    function savePrefs(cap, filters) {
      try {
        window.localStorage.setItem(PREFS_KEY, JSON.stringify({ cap, filters }));
      } catch {
        // Preferences are optional; the page still works when storage is blocked.
      }
    }

    function vendorLabel(org, isZh) {
      const key = String(org || '').toLowerCase();
      const hit = VENDORS[key];
      if (hit) return isZh ? hit[1] : hit[0];
      return String(org || '—')
        .replace(/[-_]+/g, ' ')
        .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
    }

    function monogram(row) {
      const key = String(row.org || '').toLowerCase();
      const known = {
        openai: 'OA', anthropic: 'AN', google: 'GO', meta: 'ME', xai: 'XA',
        deepseek: 'DS', alibaba: 'AL', zai: 'ZA', zhipu: 'ZA', moonshot: 'MO',
        minimax: 'MM', xiaomi: 'MI', bytedance: 'BY', tencent: 'TE', baidu: 'BA',
        stepfun: 'ST', kling: 'KL', shengshu: 'SS', unisound: 'US', mistral: 'MI',
        nvidia: 'NV', amazon: 'AM', 'microsoft-ai': 'MS',
      };
      return known[key] || key.replace(/[^a-z0-9]/g, '').slice(0, 2).toUpperCase() || 'AI';
    }

    function splitModelName(name) {
      const value = String(name || '');
      const match = value.match(/^(.*?)\s*\(([^()]*)\)\s*$/);
      if (!match) return { main: value, variant: '' };
      const variant = match[2].split(',')[0].trim();
      return { main: match[1].trim() || value, variant };
    }

    function shortModelName(name, max) {
      const base = splitModelName(name).main;
      return base.length > max ? `${base.slice(0, max - 1)}…` : base;
    }

    function seriesOf(row) {
      if (row.chinese) return row.open ? 'cn-open' : 'cn-closed';
      return row.open ? 'global-open' : 'global-closed';
    }

    function rowAriaLabel(row, options) {
      const { frontier, t, locale, isZh } = options;
      const parts = [row.name, vendorLabel(row.org, isZh)];
      if (row.source === 'benchleader') {
        parts.push(`${t(row.category === 'overall' ? 'tooltip.ratingIndex' : 'tooltip.ratingCategory')} ${formatScore(row.rating, locale)}`);
        parts.push(`${t('tooltip.rank')} #${row.rank}`);
        if (row.index != null) {
          parts.push(`${t('tooltip.index')} ${formatScore(row.index, locale)}${row.indexCi != null ? ` ± ${formatScore(row.indexCi, locale)}` : ''}`);
        }
        if (row.results != null) parts.push(`${t('tooltip.results')} ${formatInteger(row.results, locale)}`);
        if (row.effort && row.effort !== 'default' && row.effort !== 'not stated') {
          parts.push(`${t('tooltip.effort')} ${row.effort}`);
        }
      } else {
        parts.push(`${t('tooltip.rating')} ${formatScore(row.rating, locale)}`);
        parts.push(`${t('tooltip.rank')} #${row.rank}`);
        if (row.lower != null && row.upper != null) {
          parts.push(`${t('tooltip.ci')} ${formatScore(row.lower, locale)}–${formatScore(row.upper, locale)}`);
        }
        if (row.votes != null) parts.push(`${t('tooltip.votes')} ${formatInteger(row.votes, locale)}`);
      }
      parts.push(`${t('tooltip.license')} ${row.license || '—'}`);
      if (row.price) {
        if (row.price.input != null) parts.push(`${t('tooltip.input')} ${formatCost(row.price.input, false)}`);
        if (row.price.output != null) parts.push(`${t('tooltip.output')} ${formatCost(row.price.output, false)}`);
        parts.push(`${t('tooltip.blended')} ${formatCost(row.price.blended, false)}`);
      } else {
        parts.push(t('tooltip.unpriced'));
      }
      if (row.open) parts.push(t('tooltip.open'));
      if (row.chinese) parts.push(t('tooltip.chinese'));
      if (frontier) parts.push(t('tooltip.frontier'));
      return parts.join(', ');
    }

    function normalizeForSearch(value) {
      return String(value || '')
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\p{L}\p{N}]+/gu, '');
    }

    function buildSearchText(row) {
      const tags = [
        row.name, row.modelId, row.configurationId, row.effort, row.developer,
        row.org, vendorLabel(row.org, false), vendorLabel(row.org, true), row.license,
      ];
      if (row.open) tags.push('open weights', 'open', '开源', '开放权重');
      if (row.chinese) tags.push('chinese', 'china', '国产', '国内');
      return tags.filter(Boolean).join(' ');
    }

    function fuzzyMatches(query, text) {
      const tokens = String(query || '').trim().split(/\s+/).map(normalizeForSearch).filter(Boolean);
      if (!tokens.length) return false;
      const haystack = normalizeForSearch(text);
      return tokens.every((token) => {
        if (haystack.includes(token)) return true;
        let cursor = 0;
        for (const character of haystack) {
          if (character === token[cursor]) cursor += 1;
          if (cursor === token.length) return true;
        }
        return cursor === token.length;
      });
    }

    function paretoFrontier(points) {
      const clean = points
        .filter((point) => Number.isFinite(point.cost) && point.cost > 0 && Number.isFinite(point.rating))
        .slice()
        .sort((a, b) => a.cost - b.cost || b.rating - a.rating);
      const frontier = [];
      let best = -Infinity;
      for (const point of clean) {
        if (point.rating > best + 1e-9) {
          frontier.push(point);
          best = point.rating;
        }
      }
      return frontier;
    }

    function niceStep(raw, count) {
      if (!(raw > 0)) return 1;
      const exponent = Math.floor(Math.log10(raw / count));
      const fraction = raw / count / Math.pow(10, exponent);
      const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
      return nice * Math.pow(10, exponent);
    }

    function formatElapsed(iso, locale) {
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return '—';
      try {
        return new Intl.DateTimeFormat(locale || 'en', {
          month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
        }).format(date);
      } catch {
        return date.toLocaleString();
      }
    }

    function formatInteger(value, locale) {
      try {
        return new Intl.NumberFormat(locale || 'en', { maximumFractionDigits: 0 }).format(Number(value) || 0);
      } catch {
        return String(Math.round(Number(value) || 0));
      }
    }

    function formatScore(value, locale) {
      try {
        return new Intl.NumberFormat(locale || 'en', { maximumFractionDigits: 1 }).format(Number(value) || 0);
      } catch {
        return String(Math.round((Number(value) || 0) * 10) / 10);
      }
    }

    function formatCost(value, compact) {
      const number = Number(value);
      if (!Number.isFinite(number)) return '—';
      let digits;
      if (number >= 100) digits = 0;
      else if (number >= 10) digits = compact ? 1 : 2;
      else if (number >= 1) digits = 2;
      else if (number >= 0.1) digits = compact ? 2 : 3;
      else if (number >= 0.01) digits = compact ? 3 : 4;
      else digits = 4;
      return `$${number.toFixed(digits).replace(/0+$/, '').replace(/\.$/, '')}`;
    }

    function axisCost(value) {
      if (value >= 100) return `$${Math.round(value)}`;
      if (value >= 10) return `$${Math.round(value * 10) / 10}`;
      if (value >= 1) return `$${Math.round(value * 10) / 10}`;
      if (value >= 0.1) return `$${value.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}`;
      return `$${value.toFixed(3).replace(/0+$/, '').replace(/\.$/, '')}`;
    }

    function outputDate(value) {
      return value ? String(value).replace(/-/g, '.') : '—';
    }

    function useLocalization(ctx) {
      const [, bump] = useState(0);
      useEffect(() => ctx.locale.subscribe(() => bump((value) => value + 1)), [ctx]);
      const snapshot = ctx.locale.getSnapshot();
      const locale = String(snapshot.active || 'en');
      const t = ctx.locale.bind(NS);
      const tf = useCallback((key, params) => {
        const text = t(key);
        if (!params) return text;
        return text.replace(/\{(\w+)\}/g, (whole, name) => (
          params[name] === undefined || params[name] === null ? whole : String(params[name])
        ));
      }, [t]);
      return { t, tf, locale, isZh: locale.toLowerCase().startsWith('zh') };
    }

    function useTooltip(rootRef) {
      const [tip, setTip] = useState(null);
      const showAtPoint = useCallback((clientX, clientY, payload) => {
        const root = rootRef.current;
        if (!root) return;
        const rect = root.getBoundingClientRect();
        const width = Math.min(310, rect.width - 16);
        let x = clientX - rect.left + 18;
        if (x + width > rect.width - 8) x = clientX - rect.left - width - 14;
        if (x < 8) x = 8;
        if (x + width > rect.width - 8) x = Math.max(8, rect.width - width - 8);
        const estimatedHeight = payload && payload.row && payload.row.price ? 304 : 238;
        const viewportBottom = Math.min(window.innerHeight, rect.bottom) - 8;
        const viewportTopLimit = rect.top + 8;
        let viewportTop = clientY + 18;
        if (viewportTop + estimatedHeight > viewportBottom) {
          viewportTop = clientY - estimatedHeight - 14;
        }
        viewportTop = Math.max(viewportTopLimit, Math.min(viewportTop, viewportBottom - estimatedHeight));
        if (!Number.isFinite(viewportTop) || viewportTop < viewportTopLimit) viewportTop = viewportTopLimit;
        const y = viewportTop - rect.top;
        setTip({ ...payload, x, y });
      }, [rootRef]);
      const showFromElement = useCallback((element, payload) => {
        const rect = element.getBoundingClientRect();
        showAtPoint(rect.left + rect.width * 0.68, rect.top + rect.height * 0.5, payload);
      }, [showAtPoint]);
      const close = useCallback(() => setTip(null), []);
      return { tip, showAtPoint, showFromElement, close };
    }

    function Icon({ name, size = 18, strokeWidth = 1.8 }) {
      const common = {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, focusable: 'false', style: { display: 'block', flexShrink: 0 },
      };
      const children = {
        sparkles: [
          h('path', { key: 'a', d: 'M12 3.2 13.8 8l4.8 1.8-4.8 1.8L12 16.4l-1.8-4.8L5.4 9.8 10.2 8 12 3.2Z' }),
          h('path', { key: 'b', d: 'M19 15.5v4.2M16.9 17.6h4.2M5 3.5v3M3.5 5h3' }),
        ],
        code: [
          h('path', { key: 'a', d: 'm8.5 8-4 4 4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13' }),
        ],
        math: [
          h('path', { key: 'a', d: 'M18.5 5.5h-11l5.3 6.5-5.3 6.5h11' }),
        ],
        target: [
          h('circle', { key: 'a', cx: 12, cy: 12, r: 8.5 }),
          h('circle', { key: 'b', cx: 12, cy: 12, r: 4.7 }),
          h('circle', { key: 'c', cx: 12, cy: 12, r: 1.2, fill: 'currentColor', stroke: 'none' }),
        ],
        pen: [
          h('path', { key: 'a', d: 'm4 20 4.2-1 10.9-10.9a2.15 2.15 0 0 0-3.04-3.04L5.1 15.9 4 20Z' }),
          h('path', { key: 'b', d: 'm14.7 6.5 3 3M4 20h16' }),
        ],
        checklist: [
          h('path', { key: 'a', d: 'm4 7 2 2 4-4M4 14l2 2 4-4M14 7h6M14 13h6M14 19h6M4 20l2 1 4-5' }),
        ],
        globe: [
          h('circle', { key: 'a', cx: 12, cy: 12, r: 9 }),
          h('path', { key: 'b', d: 'M3 12h18M12 3c2.7 3 4 6 4 9s-1.3 6-4 9c-2.7-3-4-6-4-9s1.3-6 4-9Z' }),
        ],
        eye: [
          h('path', { key: 'a', d: 'M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z' }),
          h('circle', { key: 'b', cx: 12, cy: 12, r: 3 }),
        ],
        video: [
          h('rect', { key: 'a', x: 3, y: 6, width: 13.5, height: 12, rx: 3 }),
          h('path', { key: 'b', d: 'm16.5 10.5 4.5-2.3v7.6l-4.5-2.3M8 10l3.8 2L8 14Z' }),
        ],
        image: [
          h('rect', { key: 'a', x: 3.5, y: 4.5, width: 17, height: 15, rx: 3 }),
          h('circle', { key: 'b', cx: 9, cy: 9.5, r: 1.5 }),
          h('path', { key: 'c', d: 'm5 17 4.5-4.6 3 3 2.2-2.2L19 17.5M18.5 2.5v3M17 4h3' }),
        ],
        refresh: [
          h('path', { key: 'a', d: 'M20 6v5h-5M4 18v-5h5' }),
          h('path', { key: 'b', d: 'M6.4 8.6A7.2 7.2 0 0 1 19 10M5 14a7.2 7.2 0 0 0 12.6 1.4' }),
        ],
        clock: [
          h('circle', { key: 'a', cx: 12, cy: 12, r: 8.7 }),
          h('path', { key: 'b', d: 'M12 7v5.3l3.4 2' }),
        ],
        layers: [
          h('path', { key: 'a', d: 'm12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5' }),
        ],
        unlock: [
          h('rect', { key: 'a', x: 5, y: 10, width: 14, height: 10.5, rx: 2.5 }),
          h('path', { key: 'b', d: 'M8 10V7.5a4 4 0 0 1 7.5-2M12 14.2v2.4' }),
        ],
        flag: [
          h('path', { key: 'a', d: 'M5 21V4M5 4c4-2 6.5 2 10.5 0 1.6-.8 2.8-.2 3.5.3v8.4c-.7-.5-1.9-1.1-3.5-.3C11.5 14.6 9 10.6 5 12.6' }),
        ],
        check: [
          h('path', { key: 'a', d: 'm5 12.5 4.3 4.3L19 7.2' }),
        ],
        'arrow-right': [
          h('path', { key: 'a', d: 'M4 12h16M14 6l6 6-6 6' }),
        ],
        'alert': [
          h('path', { key: 'a', d: 'M12 3.5 22 20H2L12 3.5Z' }),
          h('path', { key: 'b', d: 'M12 9v5M12 17h.01' }),
        ],
        info: [
          h('circle', { key: 'a', cx: 12, cy: 12, r: 9 }),
          h('path', { key: 'b', d: 'M12 11v6M12 7.4h.01' }),
        ],
        external: [
          h('path', { key: 'a', d: 'M13.5 5H19v5.5M19 5l-8 8M10 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4' }),
        ],
        spark: [
          h('path', { key: 'a', d: 'M12 2.8 14 8l5.2 2-5.2 2-2 5.2-2-5.2L4.8 10 10 8l2-5.2ZM19 16v4M17 18h4' }),
        ],
        'chevron-down': [
          h('path', { key: 'a', d: 'm6 9 6 6 6-6' }),
        ],
        'chevron-up': [
          h('path', { key: 'a', d: 'm6 15 6-6 6 6' }),
        ],
        close: [
          h('path', { key: 'a', d: 'M6 6l12 12M18 6 6 18' }),
        ],
        search: [
          h('circle', { key: 'a', cx: 10.8, cy: 10.8, r: 6.3 }),
          h('path', { key: 'b', d: 'm15.4 15.4 4.6 4.6' }),
        ],
        chart: [
          h('path', { key: 'a', d: 'M4 20V4M4 20h16M8 16l3-5 3 2 4-7' }),
        ],
      };
      return h('svg', common, children[name] || children.sparkles);
    }

    function RadarMark({ size = 20, active = false }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 36 36', fill: 'none', 'aria-hidden': true,
        focusable: 'false', style: { display: 'block', flexShrink: 0 },
      },
      h('defs', null,
        h('linearGradient', { id: 'radarSidebarGradient', x1: 6, y1: 7, x2: 30, y2: 30, gradientUnits: 'userSpaceOnUse' },
          h('stop', { stopColor: '#4F7DFF' }),
          h('stop', { offset: 1, stopColor: '#22B8A0' }),
        ),
      ),
      h('path', {
        d: 'M18 5.5a12.5 12.5 0 1 1-8.84 3.66',
        stroke: 'url(#radarSidebarGradient)', strokeWidth: active ? 2.8 : 2.4, strokeLinecap: 'round',
      }),
      h('circle', { cx: 18, cy: 18, r: 8.2, stroke: '#4F7DFF', strokeOpacity: active ? 0.72 : 0.52, strokeWidth: 1.5 }),
      h('circle', { cx: 18, cy: 18, r: 3.9, stroke: '#4F7DFF', strokeOpacity: 0.64, strokeWidth: 1.3 }),
      h('path', { d: 'M18 18 28.5 7.5', stroke: 'url(#radarSidebarGradient)', strokeWidth: 2.3, strokeLinecap: 'round' }),
      h('circle', { cx: 27, cy: 9, r: 2.5, fill: '#FFB454' }),
      h('circle', { cx: 23.3, cy: 22.6, r: 1.7, fill: '#22B8A0' }),
      h('circle', { cx: 18, cy: 18, r: 1.7, fill: '#4F7DFF' }));
    }

    function SidebarIcon({ size = 20, active = false }) {
      return h(RadarMark, { size: Math.min(size || 20, 24), active });
    }

    function SidebarTrailing({ wide, active, label }) {
      if (!wide) {
        return h('span', {
          'aria-hidden': true,
          style: {
            display: 'block', width: 6, height: 6, borderRadius: 999,
            background: 'var(--dsw-alias-state-success-primary)',
            boxShadow: '0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-success-primary) 18%, transparent)',
          },
        });
      }
      return h('span', {
        style: {
          display: 'inline-flex', alignItems: 'center', gap: 5,
          fontSize: 10.5, fontWeight: 700, letterSpacing: '.02em',
          color: active ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-label-secondary)',
        },
      },
      h('span', {
        'aria-hidden': true,
        style: {
          width: 6, height: 6, borderRadius: 999, flex: 'none',
          background: active ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-state-success-primary)',
          boxShadow: '0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-success-primary) 16%, transparent)',
        },
      }),
      h('span', null, label || 'Live'));
    }

    function Legend({ t }) {
      return h('div', { className: 'radar-legend', role: 'group', 'aria-label': t('legend.label') },
        SERIES.map((series) => h('span', {
          className: `radar-legend-item${series.endsWith('open') ? ' is-open' : ''}`,
          key: series,
        },
          h('span', { className: `radar-dot series-${series}` }),
          h('span', null, t(`legend.${series}`)))));
    }

    function Tooltip({ tip, t, tf, locale, isZh, suffix, tooltipId }) {
      if (!tip) return null;
      const { row, capKey, total, frontier } = tip;
      const series = seriesOf(row);
      const vendor = vendorLabel(row.org, isZh);
      const parsed = splitModelName(row.name);
      const price = row.price;
      const bench = row.source === 'benchleader';
      const indexView = bench && row.category === 'overall';
      const effort = row.effort && row.effort !== 'default' && row.effort !== 'not stated' ? row.effort : '';
      const variant = parsed.variant || effort;
      return h('div', {
        id: tooltipId,
        className: `radar-tooltip series-${series}`,
        role: 'tooltip',
        style: { left: tip.x, top: tip.y },
      },
      h('div', { className: 'radar-tip-head' },
        h('span', { className: `radar-mono series-${series}` }, monogram(row)),
        h('div', { className: 'radar-tip-name-wrap' },
          h('div', { className: 'radar-tip-name' }, parsed.main || row.name),
          h('div', { className: 'radar-tip-org' }, vendor,
            variant ? h('span', { className: 'radar-tip-variant' }, variant) : null,
            suffix ? h('span', { className: 'radar-tip-variant' }, suffix) : null))),
      h('div', { className: 'radar-tip-tags' },
        h('span', { className: 'radar-tag' }, t(`legend.${series}`)),
        frontier ? h('span', { className: 'radar-tag radar-tag--accent' },
          h(Icon, { name: 'spark', size: 11 }), t('tooltip.frontier')) : null,
        row.open ? h('span', { className: 'radar-tag' }, t('tooltip.open')) : null,
        row.chinese ? h('span', { className: 'radar-tag' }, t('tooltip.chinese')) : null),
      h('div', { className: 'radar-tip-grid' },
        h('div', { className: 'radar-tip-metric' },
          h('span', { className: 'radar-tip-label' },
            t(bench ? (indexView ? 'tooltip.ratingIndex' : 'tooltip.ratingCategory') : 'tooltip.rating')),
          h('strong', { className: 'radar-tip-value' }, formatScore(row.rating, locale))),
        h('div', { className: 'radar-tip-metric' },
          h('span', { className: 'radar-tip-label' }, t('tooltip.rank')),
          h('strong', { className: 'radar-tip-value' }, `#${row.rank}`, total ? h('small', null, ` / ${total}`) : null)),
        bench
          ? h('div', { className: 'radar-tip-metric' },
            h('span', { className: 'radar-tip-label' }, t('tooltip.index')),
            h('strong', { className: 'radar-tip-value radar-tip-value--small' },
              row.index == null ? '—' : `${formatScore(row.index, locale)}${row.indexCi != null ? ` ± ${formatScore(row.indexCi, locale)}` : ''}`))
          : h('div', { className: 'radar-tip-metric' },
            h('span', { className: 'radar-tip-label' }, t('tooltip.ci')),
            h('strong', { className: 'radar-tip-value radar-tip-value--small' },
              row.lower == null || row.upper == null ? '—' : `${formatScore(row.lower, locale)} – ${formatScore(row.upper, locale)}`)),
        bench
          ? h('div', { className: 'radar-tip-metric' },
            h('span', { className: 'radar-tip-label' }, t('tooltip.results')),
            h('strong', { className: 'radar-tip-value' }, row.results == null ? '—' : formatInteger(row.results, locale)))
          : h('div', { className: 'radar-tip-metric' },
            h('span', { className: 'radar-tip-label' }, t('tooltip.votes')),
            h('strong', { className: 'radar-tip-value' }, row.votes == null ? '—' : formatInteger(row.votes, locale)))),
      price ? h('div', { className: 'radar-tip-price' },
        price.input != null && price.output != null
          ? h('div', { className: 'radar-tip-price-row' },
            h('span', null, t('tooltip.input')), h('strong', null, formatCost(price.input, false)))
          : null,
        price.input != null && price.output != null
          ? h('div', { className: 'radar-tip-price-row' },
            h('span', null, t('tooltip.output')), h('strong', null, formatCost(price.output, false)))
          : null,
        h('div', { className: 'radar-tip-price-row radar-tip-price-row--accent' },
          h('span', null, `${t('tooltip.blended')} · ${t('tooltip.costBasis')}`),
          h('strong', null, formatCost(price.blended, false))))
        : h('div', { className: 'radar-tip-unpriced' }, t('tooltip.unpriced')),
      h('div', { className: 'radar-tip-foot' },
        h('span', null, t('tooltip.license')),
        h('span', { className: 'radar-tip-license' }, row.license || '—'),
        row.modelId ? h('span', { className: 'radar-tip-id' }, row.modelId) : null));
    }

    function EmptyState({ icon, title, body, actions }) {
      return h('div', { className: 'radar-empty' },
        h('span', { className: 'radar-empty-icon' }, h(Icon, { name: icon || 'chart', size: 26 })),
        h('div', { className: 'radar-empty-copy' },
          h('h3', null, title),
          h('p', null, body)),
        actions && actions.length ? h('div', { className: 'radar-empty-actions' },
          actions.map((action, index) => h('button', {
            key: `${action.label}-${index}`,
            type: 'button',
            className: action.primary ? 'radar-primary-btn' : 'radar-ghost-btn',
            onClick: action.onClick,
          }, action.label, h(Icon, { name: 'arrow-right', size: 14 })))) : null);
    }

    function RankingChart({
      t, tf, rows, cap, totalRanked, publishedAt, locale, isZh, resetKey, onReset,
    }) {
      const [expanded, setExpanded] = useState(false);
      useEffect(() => { setExpanded(false); }, [resetKey]);
      const rootRef = useRef(null);
      const { tip, showAtPoint, showFromElement, close } = useTooltip(rootRef);
      const baseCount = 12;
      const shown = useMemo(() => (
        expanded ? rows : rows.slice(0, baseCount)
      ), [rows, expanded]);

      let lo = 0;
      let hi = 1;
      if (rows.length) {
        const ratings = rows.map((row) => row.rating);
        const min = Math.min.apply(null, ratings);
        const max = Math.max.apply(null, ratings);
        lo = Math.floor((min - 8) / 10) * 10;
        hi = Math.ceil((max + 4) / 10) * 10;
        if (hi <= lo) hi = lo + 10;
      }
      const span = hi - lo || 1;
      const canExpand = rows.length > baseCount;
      const extraCount = Math.max(0, rows.length - shown.length);
      const capLabel = t(`cap.${cap.key}`);
      const completeList = totalRanked <= 100;
      const bench = cap.source === 'benchleader';
      const subtitle = bench
        ? tf(cap.category === 'overall' ? 'chart1.subtitleBenchLeaderIndex' : 'chart1.subtitleBenchLeaderCategory', {
          shown: cap.fetchedCount || rows.length,
          total: totalRanked,
          version: cap.indexVersion || '—',
        })
        : tf(completeList ? 'chart1.subtitleAll' : 'chart1.subtitle', { total: totalRanked });

      function payloadFor(row) {
        return { row, capKey: cap.key, total: totalRanked, frontier: false };
      }

      return h('section', {
        ref: rootRef, className: 'radar-card radar-rank-card', id: 'radar-ranking',
        'aria-labelledby': 'radar-ranking-title',
      },
      h('div', { className: 'radar-card-head' },
        h('div', { className: 'radar-heading-wrap' },
          h('span', { className: 'radar-step' }, '01'),
          h('div', { className: 'radar-heading-copy' },
            h('div', { className: 'radar-kicker' }, t('chart1.kicker')),
            h('h2', { id: 'radar-ranking-title', className: 'radar-h2' },
              t('chart1.title'),
              h('span', { className: 'radar-h2-cap' }, h(Icon, { name: cap.icon, size: 18 }), capLabel)),
            h('p', { className: 'radar-card-sub' },
              subtitle))),
        h('div', { className: 'radar-head-side' },
          h('span', { className: 'radar-chip' },
            h(Icon, { name: 'clock', size: 13 }),
            tf('sync.published', { date: outputDate(publishedAt) })))),
      h('div', { className: 'radar-card-tools' },
        h(Legend, { t }),
        rows.length ? h('span', { className: 'radar-tool-note' },
          tf('chart1.axisNote', { lo })) : null),

      !rows.length ? h(EmptyState, {
        icon: 'layers',
        title: t('chart1.emptyTitle'),
        body: t('chart1.emptyBody'),
        actions: [{ label: t('chart1.reset'), onClick: onReset, primary: true }],
      }) : h(React.Fragment, null,
        h('div', { className: 'radar-bars', 'aria-label': tf('filter.result', { n: rows.length }) },
          shown.map((row) => {
            const series = seriesOf(row);
            const parsed = splitModelName(row.name);
            const variant = parsed.variant
              || (row.effort && row.effort !== 'default' && row.effort !== 'not stated' ? row.effort : '');
            const percent = Math.max(3, Math.min(100, ((row.rating - lo) / span) * 100));
            const vendor = vendorLabel(row.org, isZh);
            const payload = payloadFor(row);
            const aria = rowAriaLabel(row, { frontier: false, t, locale, isZh });
            return h('button', {
              key: `${row.rank}:${row.name}`,
              type: 'button',
              className: `radar-bar-row series-${series}`,
              'aria-label': aria,
              'aria-describedby': tip ? 'radar-ranking-tooltip' : undefined,
              onMouseMove: (event) => showAtPoint(event.clientX, event.clientY, payload),
              onMouseLeave: close,
              onClick: (event) => showAtPoint(event.clientX, event.clientY, payload),
              onFocus: (event) => showFromElement(event.currentTarget, payload),
              onBlur: close,
              onKeyDown: (event) => { if (event.key === 'Escape') close(); },
            },
            h('span', { className: `radar-rank${row.rank <= 3 ? ' is-top' : ''}` }, row.rank),
            h('span', { className: 'radar-model' },
              h('span', { className: 'radar-model-line' },
                h('span', { className: 'radar-model-name' }, parsed.main || row.name),
                variant ? h('span', { className: 'radar-variant' }, variant) : null),
              h('span', { className: 'radar-org' },
                h('span', { className: 'radar-org-name' }, vendor),
                row.chinese ? h('span', { className: 'radar-row-badge' }, t('badge.chinese')) : null,
                row.open ? h('span', { className: 'radar-row-badge radar-row-badge--open' }, t('badge.open')) : null)),
            h('span', { className: 'radar-bar-area', 'aria-hidden': true },
              h('span', { className: 'radar-bar-track' },
                h('span', {
                  className: `radar-bar-fill series-${series}`,
                  style: { width: `${percent.toFixed(2)}%` },
                }))),
            h('span', { className: 'radar-score' }, formatScore(row.rating, locale)));
          })),
        rows.length > 0 ? h('div', { className: 'radar-axis-row', 'aria-hidden': true },
          h('span', { className: 'radar-axis-spacer' }),
          h('span', { className: 'radar-axis-spacer' }),
          h('div', { className: 'radar-axis' },
            [0, 0.25, 0.5, 0.75, 1].map((fraction) => h('span', { key: fraction },
              formatScore(lo + span * fraction, locale)))),
          h('span', { className: 'radar-axis-spacer' })) : null,
        canExpand ? h('div', { className: 'radar-more-row' },
          h('button', {
            type: 'button',
            className: 'radar-ghost-btn radar-more-btn',
            onClick: () => setExpanded((value) => !value),
            'aria-expanded': expanded,
          },
          h(Icon, { name: expanded ? 'chevron-up' : 'chevron-down', size: 14 }),
          expanded ? t('chart1.showLess') : tf('chart1.showMore', { n: extraCount }))) : null),
      h(Tooltip, { tip, t, tf, locale, isZh, tooltipId: 'radar-ranking-tooltip' }));
    }

    function ParetoCard({
      t, tf, cap, rows, filters, onSelectCap, onClearFilters, locale, isZh, totalRanked, publishedAt,
    }) {
      const rootRef = useRef(null);
      const wrapRef = useRef(null);
      const { tip, showAtPoint, showFromElement, close } = useTooltip(rootRef);
      const [width, setWidth] = useState(720);
      const capKey = cap.key;

      const priced = useMemo(() => rows
        .filter((row) => row.price && Number(row.price.blended) > 0)
        .map((row) => ({
          ...row,
          __key: `${capKey}::${row.rank}::${row.name}`,
          cost: Number(row.price.blended),
        })), [rows, capKey]);
      const filterKey = filters.join(',');
      const [search, setSearch] = useState('');
      useEffect(() => { setSearch(''); }, [capKey, filterKey]);
      const trimmedSearch = search.trim();
      const searchActive = trimmedSearch.length > 0;
      const searchMatches = useMemo(() => {
        if (!searchActive) return new Set();
        return new Set(priced
          .filter((row) => fuzzyMatches(trimmedSearch, buildSearchText(row)))
          .map((row) => row.__key));
      }, [priced, trimmedSearch, searchActive]);

      const frontier = useMemo(() => paretoFrontier(priced), [priced]);
      const frontierKeys = useMemo(() => new Set(frontier.map((row) => row.__key)), [frontier]);
      const sortedFrontier = useMemo(
        () => frontier.slice().sort((a, b) => b.rating - a.rating),
        [frontier],
      );
      const picks = sortedFrontier;
      const sortedPriced = useMemo(
        () => priced.slice().sort((a, b) => b.rating - a.rating || a.cost - b.cost),
        [priced],
      );
      const hasSplitPrices = sortedPriced.some((row) => (
        row.price && row.price.input != null && row.price.output != null
      ));
      const tableHeaders = hasSplitPrices
        ? ['table.model', 'table.score', 'table.blended', 'table.input', 'table.output', 'table.license']
        : ['table.model', 'table.score', 'table.blended', 'table.license'];
      const hasPrices = priced.length > 0 && frontier.length > 0;
      const isVideo = cap.kind === 'video';
      const cheapest = frontier[0] || null;
      const best = sortedFrontier[0] || null;
      const ratingUnit = cap.source === 'benchleader'
        ? t(cap.key === 'overall' ? 'unit.index' : 'unit.score')
        : t('unit.elo');

      useEffect(() => {
        const element = wrapRef.current;
        if (!element || !hasPrices) return undefined;
        const measure = () => {
          const next = Math.floor(element.getBoundingClientRect().width);
          if (next > 0) setWidth((previous) => (previous === next ? previous : next));
        };
        measure();
        if (typeof ResizeObserver === 'undefined') return undefined;
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
      }, [hasPrices, capKey]);

      const emptyActions = [];
      if (isVideo) {
        emptyActions.push({
          label: t('chart2.viewOverall'),
          onClick: () => onSelectCap('overall'),
          primary: true,
        });
      } else if (filters.length > 0) {
        emptyActions.push({
          label: t('chart2.clearFilters'),
          onClick: onClearFilters,
          primary: true,
        });
      }

      let scatter = null;
      if (hasPrices) {
        const height = width < 520 ? 340 : 420;
        const margin = {
          top: 26,
          right: width < 520 ? 14 : 22,
          bottom: width < 520 ? 48 : 54,
          left: width < 520 ? 44 : 58,
        };
        const innerW = Math.max(120, width - margin.left - margin.right);
        const innerH = Math.max(150, height - margin.top - margin.bottom);
        const plotRight = margin.left + innerW;
        const plotBottom = margin.top + innerH;
        const xLogs = priced.map((row) => Math.log10(row.cost));
        let xmin = Math.min.apply(null, xLogs);
        let xmax = Math.max.apply(null, xLogs);
        if (xmax - xmin < 0.7) {
          const middle = (xmin + xmax) / 2;
          xmin = middle - 0.45;
          xmax = middle + 0.45;
        } else {
          const pad = (xmax - xmin) * 0.055;
          xmin -= pad;
          xmax += pad;
        }
        const ratingValues = priced.map((row) => row.rating);
        const ratingMin = Math.min.apply(null, ratingValues);
        const ratingMax = Math.max.apply(null, ratingValues);
        const yStep = niceStep((ratingMax - ratingMin) * 1.2, 5);
        let ymin = Math.floor((ratingMin - yStep * 0.5) / yStep) * yStep;
        let ymax = Math.ceil((ratingMax + yStep * 0.5) / yStep) * yStep;
        if (ymax <= ymin) ymax = ymin + yStep;
        const sx = (cost) => margin.left + ((Math.log10(cost) - xmin) / (xmax - xmin)) * innerW;
        const sy = (rating) => margin.top + (1 - (rating - ymin) / (ymax - ymin)) * innerH;

        const xTicks = [];
        for (let exponent = Math.floor(xmin) - 1; exponent <= Math.ceil(xmax) + 1; exponent += 1) {
          [1, 2, 5].forEach((mantissa) => {
            const value = mantissa * Math.pow(10, exponent);
            const logarithm = Math.log10(value);
            if (logarithm >= xmin - 1e-9 && logarithm <= xmax + 1e-9) xTicks.push(value);
          });
        }
        if (xTicks.length < 2) xTicks.push(Math.pow(10, xmin), Math.pow(10, xmax));
        xTicks.sort((a, b) => a - b);
        const yTicks = [];
        for (let value = ymin; value <= ymax + yStep * 0.01; value += yStep) yTicks.push(value);

        const frontierCoords = frontier.map((row) => ({
          row,
          x: sx(row.cost),
          y: sy(row.rating),
        }));
        let linePath = `M ${frontierCoords[0].x.toFixed(2)} ${frontierCoords[0].y.toFixed(2)}`;
        for (let i = 1; i < frontierCoords.length; i += 1) {
          linePath += ` H ${frontierCoords[i].x.toFixed(2)} V ${frontierCoords[i].y.toFixed(2)}`;
        }
        let areaPath = `M ${frontierCoords[0].x.toFixed(2)} ${plotBottom.toFixed(2)} L ${frontierCoords[0].x.toFixed(2)} ${frontierCoords[0].y.toFixed(2)}`;
        for (let i = 1; i < frontierCoords.length; i += 1) {
          areaPath += ` H ${frontierCoords[i].x.toFixed(2)} V ${frontierCoords[i].y.toFixed(2)}`;
        }
        areaPath += ` H ${plotRight.toFixed(2)} V ${plotBottom.toFixed(2)} Z`;

        const points = priced.map((row) => ({
          row,
          x: sx(row.cost),
          y: sy(row.rating),
          frontier: frontierKeys.has(row.__key),
        }));
        points.sort((a, b) => Number(a.frontier) - Number(b.frontier));

        const placed = [];
        const labels = [];
        const labelLimit = width < 520 ? 4 : 7;
        const labelChars = width < 520 ? 15 : 24;
        const labelRows = [];
        const labeledKeys = new Set();
        if (searchActive) {
          priced
            .filter((row) => searchMatches.has(row.__key))
            .sort((a, b) => b.rating - a.rating)
            .slice(0, width < 520 ? 8 : 14)
            .forEach((row) => {
              if (labeledKeys.has(row.__key)) return;
              labeledKeys.add(row.__key);
              labelRows.push({ row, isMatch: true });
            });
        }
        frontier.slice().sort((a, b) => b.rating - a.rating).slice(0, labelLimit).forEach((row) => {
          if (labeledKeys.has(row.__key)) return;
          labeledKeys.add(row.__key);
          labelRows.push({ row, isMatch: false });
        });
        labelRows.forEach(({ row, isMatch }) => {
          const point = points.find((item) => item.row.__key === row.__key);
          if (!point) return;
          const text = shortModelName(row.name, labelChars);
          const textWidth = Math.min(width < 520 ? 115 : 190, text.length * (width < 520 ? 6.1 : 6.4) + 4);
          const textHeight = 15;
          const candidates = [
            { x: point.x + 9, y: point.y - 11, anchor: 'start' },
            { x: point.x + 9, y: point.y + 18, anchor: 'start' },
            { x: point.x - 9 - textWidth, y: point.y - 11, anchor: 'start' },
            { x: point.x - 9 - textWidth, y: point.y + 18, anchor: 'start' },
            { x: point.x - textWidth / 2, y: point.y - 18, anchor: 'start' },
          ];
          for (const candidate of candidates) {
            const box = {
              left: candidate.x - 3,
              top: candidate.y - 12,
              right: candidate.x + textWidth + 3,
              bottom: candidate.y + 5,
            };
            if (box.left < margin.left || box.right > width - margin.right + 3) continue;
            if (box.top < margin.top - 3 || box.bottom > margin.top + innerH - 2) continue;
            const collision = placed.some((other) => !(
              box.right < other.left || box.left > other.right
              || box.bottom < other.top || box.top > other.bottom
            ));
            if (collision) continue;
            placed.push(box);
            labels.push({
              key: row.__key,
              x: candidate.x,
              y: candidate.y,
              anchor: candidate.anchor,
              text,
              isMatch,
            });
            break;
          }
        });

        const ariaPlot = `${t('chart2.title')} — ${t(`cap.${cap.key}`)} — ${tf('chart2.ofPriced', { n: priced.length })}`;
        scatter = h(React.Fragment, null,
          h('div', { className: 'radar-scatter-wrap', ref: wrapRef },
            h('svg', {
              className: 'radar-scatter', width, height, viewBox: `0 0 ${width} ${height}`,
              role: 'group', 'aria-label': ariaPlot,
            },
            h('defs', null,
              h('linearGradient', { id: 'radarParetoArea', x1: 0, y1: 0, x2: 0, y2: 1 },
                h('stop', { offset: 0, stopColor: 'var(--dsw-alias-brand-primary)', stopOpacity: 0.14 }),
                h('stop', { offset: 1, stopColor: 'var(--dsw-alias-brand-primary)', stopOpacity: 0.015 }))),
            xTicks.map((value) => {
              const x = sx(value);
              return h('line', {
                key: `vx-${value}`, x1: x, x2: x, y1: margin.top, y2: plotBottom,
                className: 'radar-grid-line',
              });
            }),
            yTicks.map((value) => {
              const y = sy(value);
              return h('line', {
                key: `hy-${value}`, x1: margin.left, x2: plotRight, y1: y, y2: y,
                className: 'radar-grid-line',
              });
            }),
            h('path', { d: areaPath, className: 'radar-pareto-area' }),
            h('path', { d: linePath, className: 'radar-frontier-line' }),
            h('text', {
              x: margin.left + 8, y: margin.top + 14, className: 'radar-plot-hint',
            }, t('chart2.hint')),
            width >= 460 ? h('text', {
              x: plotRight - 8, y: plotBottom - 9, textAnchor: 'end', className: 'radar-plot-zone-label',
            }, t('chart2.dominatedZone')) : null,
            yTicks.map((value) => h('text', {
              key: `ty-${value}`, x: margin.left - 9, y: sy(value) + 3.5,
              textAnchor: 'end', className: 'radar-tick',
            }, formatScore(value, locale))),
            xTicks.map((value) => h('text', {
              key: `tx-${value}`, x: sx(value), y: plotBottom + 18,
              textAnchor: 'middle', className: 'radar-tick',
            }, axisCost(value))),
            h('text', {
              x: margin.left + innerW / 2, y: height - 9, textAnchor: 'middle', className: 'radar-axis-title',
            }, t('chart2.xLabel')),
            h('text', {
              x: 12, y: margin.top + innerH / 2, textAnchor: 'middle', className: 'radar-axis-title',
              transform: `rotate(-90 12 ${margin.top + innerH / 2})`,
            }, cap.source === 'benchleader'
              ? t(cap.key === 'overall' ? 'chart2.yLabelIndex' : 'chart2.yLabelCategory')
              : t('chart2.yLabel')),
            points.map((point) => {
              const row = point.row;
              const series = seriesOf(row);
              const payload = {
                row, capKey, total: totalRanked, frontier: point.frontier,
              };
              const aria = rowAriaLabel(row, {
                frontier: point.frontier, t, locale, isZh,
              });
              const openClass = row.open ? ' is-open' : '';
              const isMatch = searchActive && searchMatches.has(row.__key);
              const isDimmed = searchActive && !isMatch;
              return h('g', {
                key: row.__key,
                className: `radar-point${point.frontier ? ' is-frontier' : ''}${isMatch ? ' is-match' : ''}${isDimmed ? ' is-dimmed' : ''}`,
                tabIndex: 0,
                role: 'img',
                'aria-label': aria,
                'aria-describedby': tip ? 'radar-pareto-tooltip' : undefined,
                onMouseMove: (event) => showAtPoint(event.clientX, event.clientY, payload),
                onMouseLeave: close,
                onPointerDown: (event) => showAtPoint(event.clientX, event.clientY, payload),
                onFocus: (event) => showFromElement(event.currentTarget, payload),
                onBlur: close,
                onKeyDown: (event) => { if (event.key === 'Escape') close(); },
              },
              isMatch ? h('circle', {
                className: 'radar-point-halo', cx: point.x, cy: point.y, r: width < 520 ? 10 : 11.5,
              }) : null,
              h('circle', { className: 'radar-hit-area', cx: point.x, cy: point.y, r: 13 }),
              point.frontier
                ? h('rect', {
                  className: `radar-point-shape${openClass} series-${series}`,
                  x: point.x - 5.2, y: point.y - 5.2, width: 10.4, height: 10.4, rx: 2.2,
                  transform: `rotate(45 ${point.x} ${point.y})`,
                })
                : h('circle', {
                  className: `radar-point-shape radar-point-shape--dot${openClass} series-${series}`,
                  cx: point.x, cy: point.y, r: width < 520 ? 3.3 : 3.9,
                }));
            }),
            labels.map((label) => h('text', {
              key: `label-${label.key}`,
              x: label.x, y: label.y, textAnchor: label.anchor,
              className: `radar-point-label${label.isMatch ? ' is-match' : ''}`,
            }, label.text)))));

        scatter = h(React.Fragment, null,
          scatter,
          h('aside', { className: 'radar-pareto-side', 'aria-label': t('chart2.picksTitle') },
            h('div', { className: 'radar-side-kicker' }, t('chart2.picksKicker')),
            h('h3', { className: 'radar-side-title' }, t('chart2.picksTitle')),
            h('p', { className: 'radar-side-sub' }, t('chart2.picksSub')),
            picks.length ? h('div', { className: 'radar-pick-list' },
              picks.map((row, index) => {
                const payload = {
                  row, capKey, total: totalRanked, frontier: true,
                };
                return h('button', {
                  key: row.__key,
                  type: 'button',
                  className: `radar-pick series-${seriesOf(row)}${searchActive ? (searchMatches.has(row.__key) ? ' is-match' : ' is-dimmed') : ''}`,
                  'aria-label': rowAriaLabel(row, { frontier: true, t, locale, isZh }),
                  'aria-describedby': tip ? 'radar-pareto-tooltip' : undefined,
                  onMouseEnter: (event) => showFromElement(event.currentTarget, payload),
                  onMouseLeave: close,
                  onFocus: (event) => showFromElement(event.currentTarget, payload),
                  onBlur: close,
                  onClick: (event) => showFromElement(event.currentTarget, payload),
                },
                h('span', { className: 'radar-pick-index' }, String(index + 1).padStart(2, '0')),
                h('span', { className: 'radar-pick-copy' },
                  h('span', { className: 'radar-pick-name' }, shortModelName(row.name, 28)),
                  h('span', { className: 'radar-pick-org' }, vendorLabel(row.org, isZh))),
                h('span', { className: 'radar-pick-value' },
                  h('strong', null, formatCost(row.cost, true)),
                  h('small', null, `${formatScore(row.rating, locale)} ${ratingUnit}`)));
              })) : h('p', { className: 'radar-side-empty' }, t('chart2.picksEmpty'))));
      }

      return h('section', {
        ref: rootRef, className: 'radar-card radar-pareto-card', id: 'radar-pareto',
        'aria-labelledby': 'radar-pareto-title',
      },
      h('div', { className: 'radar-card-head' },
        h('div', { className: 'radar-heading-wrap' },
          h('span', { className: 'radar-step' }, '02'),
          h('div', { className: 'radar-heading-copy' },
            h('div', { className: 'radar-kicker' }, t('chart2.kicker')),
            h('h2', { id: 'radar-pareto-title', className: 'radar-h2' },
              t('chart2.title'),
              h('span', { className: 'radar-h2-cap radar-h2-cap--pareto' },
                h(Icon, { name: cap.icon, size: 18 }), t(`cap.${cap.key}`))),
            h('p', { className: 'radar-card-sub' }, t('chart2.subtitle')))),
        h('div', { className: 'radar-head-side' },
          h('span', { className: 'radar-chip' },
            h(Icon, { name: 'clock', size: 13 }),
            tf('sync.published', { date: outputDate(publishedAt) })))),
      hasPrices ? h('div', { className: 'radar-card-tools radar-card-tools--pareto' },
        h('div', { className: 'radar-legend' },
          h('span', { className: 'radar-legend-item' },
            h('span', { className: 'radar-legend-diamond' }), t('chart2.frontier')),
          h('span', { className: 'radar-legend-item' },
            h('span', { className: 'radar-legend-mini-dot' }), t('chart2.dominated'))),
        h(Legend, { t })) : null,
      hasPrices ? h('div', { className: 'radar-pareto-metrics' },
        h('div', { className: 'radar-metric' },
          h('span', { className: 'radar-metric-label' }, t('chart2.frontierCount')),
          h('div', { className: 'radar-metric-main' },
            h('strong', { className: 'radar-metric-number' }, frontier.length),
            h('span', { className: 'radar-metric-unit' }, tf('chart2.ofPriced', { n: priced.length })))),
        h('div', { className: 'radar-metric' },
          h('span', { className: 'radar-metric-label' }, t('chart2.bestPerf')),
          h('strong', { className: 'radar-metric-name' }, best ? shortModelName(best.name, 28) : '—'),
          h('span', { className: 'radar-metric-unit' }, best ? `${formatScore(best.rating, locale)} ${ratingUnit}` : '—')),
        h('div', { className: 'radar-metric' },
          h('span', { className: 'radar-metric-label' }, t('chart2.lowestCost')),
          h('strong', { className: 'radar-metric-name' }, cheapest ? shortModelName(cheapest.name, 28) : '—'),
          h('span', { className: 'radar-metric-unit' },
            cheapest ? `${formatCost(cheapest.cost, false)} / 1M` : '—'))) : null,
      hasPrices ? h('div', { className: 'radar-pareto-search-row' },
        h('div', { className: 'radar-search-box', role: 'search' },
          h(Icon, { name: 'search', size: 15 }),
          h('input', {
            type: 'search',
            className: 'radar-search-input',
            value: search,
            placeholder: t('chart2.searchPlaceholder'),
            'aria-label': t('chart2.searchLabel'),
            autoComplete: 'off',
            spellCheck: false,
            onChange: (event) => setSearch(event.target.value),
            onKeyDown: (event) => { if (event.key === 'Escape') setSearch(''); },
          }),
          search ? h('button', {
            type: 'button',
            className: 'radar-search-clear',
            onClick: () => setSearch(''),
            'aria-label': t('chart2.searchClear'),
          }, h(Icon, { name: 'close', size: 12 })) : null),
        h('span', { className: 'radar-search-status', role: 'status', 'aria-live': 'polite' },
          searchActive
            ? (searchMatches.size ? tf('chart2.searchCount', { n: searchMatches.size }) : t('chart2.searchEmpty'))
            : t('chart2.searchHint'))) : null,
      hasPrices ? h('div', { className: 'radar-pareto-layout' }, scatter) : h(EmptyState, {
        icon: isVideo ? 'video' : 'chart',
        title: isVideo ? t('chart2.noPriceVideoTitle') : t('chart2.noPriceTitle'),
        body: isVideo ? t('chart2.noPriceVideoBody') : t('chart2.noPriceBody'),
        actions: emptyActions,
      }),
      hasPrices ? h('details', { className: 'radar-data-details' },
        h('summary', null, tf('chart2.tableToggle', { n: sortedPriced.length })),
        h('div', { className: 'radar-data-table-wrap' },
          h('table', { className: 'radar-data-table' },
            h('thead', null,
              h('tr', null,
                tableHeaders.map((key) => h('th', { key, scope: 'col' }, t(key))))),
            h('tbody', null,
              sortedPriced.map((row) => {
                const scopeBits = [
                  row.chinese ? t('badge.chinese') : null,
                  row.open ? t('badge.open') : null,
                ].filter(Boolean).join(' · ');
                return h('tr', {
                  key: row.__key,
                  className: searchActive ? (searchMatches.has(row.__key) ? 'is-match' : 'is-dimmed') : undefined,
                },
                  h('td', { className: 'radar-table-model' },
                    h('span', null, shortModelName(row.name, 44)),
                    scopeBits ? h('small', { className: 'radar-table-scope' }, scopeBits) : null),
                  h('td', null, formatScore(row.rating, locale)),
                  h('td', null, formatCost(row.cost, false)),
                  hasSplitPrices ? h('td', null, row.price.input == null ? '—' : formatCost(row.price.input, false)) : null,
                  hasSplitPrices ? h('td', null, row.price.output == null ? '—' : formatCost(row.price.output, false)) : null,
                  h('td', null, row.license || '—'));
              }))))) : null,
      h(Tooltip, { tip, t, tf, locale, isZh, tooltipId: 'radar-pareto-tooltip' }));
    }

    function LoadingView({ t }) {
      return h('div', { className: 'radar-root' },
        h('style', null, CSS),
        h('div', { className: 'radar-shell radar-state-shell' },
          h('div', { className: 'radar-state-brand' },
            h(RadarMark, { size: 38, active: true }),
            h('div', null,
              h('span', { className: 'radar-state-eyebrow' }, 'AI MODEL RADAR'),
              h('strong', null, t('brand.h1')))),
          h('div', { className: 'radar-loading-card', role: 'status', 'aria-live': 'polite' },
            h('div', { className: 'radar-orbit', 'aria-hidden': true },
              h('span', { className: 'radar-orbit-ring radar-orbit-ring--1' }),
              h('span', { className: 'radar-orbit-ring radar-orbit-ring--2' }),
              h('span', { className: 'radar-orbit-ring radar-orbit-ring--3' }),
              h('span', { className: 'radar-orbit-sweep' }),
              h('span', { className: 'radar-orbit-dot radar-orbit-dot--1' }),
              h('span', { className: 'radar-orbit-dot radar-orbit-dot--2' })),
            h('div', { className: 'radar-loading-copy' },
              h('h1', { className: 'radar-loading-title' }, t('loading.title')),
              h('p', null, t('loading.body')),
              h('div', { className: 'radar-loading-dots', 'aria-hidden': true },
                h('span', null), h('span', null), h('span', null)))),
          h('div', { className: 'radar-loading-grid', 'aria-hidden': true },
            h('div', { className: 'radar-skeleton radar-skeleton--filter' }),
            h('div', { className: 'radar-skeleton radar-skeleton--chart' }),
            h('div', { className: 'radar-skeleton radar-skeleton--chart radar-skeleton--tall' }))));
    }

    function FatalView({ t, tf, detail, onRetry }) {
      return h('div', { className: 'radar-root' },
        h('style', null, CSS),
        h('div', { className: 'radar-shell radar-state-shell' },
          h('div', { className: 'radar-state-brand' },
            h(RadarMark, { size: 38, active: true }),
            h('div', null,
              h('span', { className: 'radar-state-eyebrow' }, 'AI MODEL RADAR'),
              h('strong', null, t('brand.h1')))),
          h('div', { className: 'radar-error-card', role: 'alert' },
            h('span', { className: 'radar-error-icon' }, h(Icon, { name: 'alert', size: 30 })),
            h('h1', null, t('error.title')),
            h('p', null, t('error.body')),
            detail ? h('div', { className: 'radar-error-detail' }, tf('error.detail', { detail })) : null,
            h('button', { type: 'button', className: 'radar-primary-btn', onClick: onRetry },
              h(Icon, { name: 'refresh', size: 15 }),
              t('error.retry')))));
    }

    function RadarPage({ ctx }) {
      const { t, tf, locale, isZh } = useLocalization(ctx);
      const initialPrefs = useMemo(readPrefs, []);
      const [capKey, setCapKey] = useState(initialPrefs.cap);
      const [filters, setFilters] = useState(initialPrefs.filters);
      const [data, setData] = useState(null);
      const [status, setStatus] = useState('loading');
      const [error, setError] = useState(null);
      const [refreshing, setRefreshing] = useState(false);
      const [refreshError, setRefreshError] = useState(null);
      const seqRef = useRef(0);
      const busyRef = useRef(false);
      const hasDataRef = useRef(false);
      const lastGeneratedAtRef = useRef(0);
      const lastAttemptAtRef = useRef(0);

      const load = useCallback(async (force, initial) => {
        if (busyRef.current && !initial) return;
        busyRef.current = true;
        lastAttemptAtRef.current = Date.now();
        if (!initial) setRefreshing(true);
        setRefreshError(null);
        const seq = ++seqRef.current;
        try {
          const response = await fetch(ENDPOINT + (force ? '?refresh=1' : ''), {
            method: 'GET',
            headers: { accept: 'application/json' },
            cache: 'no-store',
            credentials: 'same-origin',
          });
          let body = null;
          try { body = await response.json(); } catch { body = null; }
          if (seq !== seqRef.current) return;
          if (!response.ok || !body || !body.capabilities) {
            const detail = body && body.error && body.error.detail
              ? body.error.detail : `HTTP ${response.status}`;
            throw new Error(detail);
          }
          setData(body);
          hasDataRef.current = true;
          const generatedAt = Date.parse(body.generatedAt);
          lastGeneratedAtRef.current = Number.isFinite(generatedAt) ? generatedAt : Date.now();
          setStatus('ready');
          setError(null);
        } catch (caught) {
          if (seq !== seqRef.current) return;
          const detail = caught instanceof Error ? caught.message : String(caught);
          if (hasDataRef.current) setRefreshError(detail);
          else {
            setError(detail);
            setStatus('error');
          }
        } finally {
          if (seq === seqRef.current) {
            busyRef.current = false;
            setRefreshing(false);
          }
        }
      }, []);

      useEffect(() => {
        load(false, true);
        return () => {
          seqRef.current += 1;
          busyRef.current = false;
        };
      }, [load]);

      const refreshSeconds = Math.max(30, Number(data && data.refreshSeconds) || 86400);
      useEffect(() => {
        const intervalMs = refreshSeconds * 1000;
        const check = () => {
          if (document.visibilityState !== 'visible' || busyRef.current) return;
          if (!lastGeneratedAtRef.current) return;
          const now = Date.now();
          if (now - lastGeneratedAtRef.current < intervalMs) return;
          // After a failed daily refresh, retry at most every 15 minutes
          // instead of hammering the upstream on every check tick.
          if (now - lastAttemptAtRef.current < Math.min(intervalMs, 15 * 60 * 1000)) return;
          load(false, false);
        };
        const timer = window.setInterval(check, Math.max(1000, Math.min(60 * 1000, intervalMs)));
        document.addEventListener('visibilitychange', check);
        return () => {
          window.clearInterval(timer);
          document.removeEventListener('visibilitychange', check);
        };
      }, [load, refreshSeconds]);

      useEffect(() => { savePrefs(capKey, filters); }, [capKey, filters]);

      const capabilities = (data && data.capabilities) || {};
      const availableCaps = CAPS.filter((item) => capabilities[item.key]);
      const activeDescriptor = availableCaps.find((item) => item.key === capKey)
        || availableCaps[0] || CAPS[0];
      const activeCap = capabilities[activeDescriptor.key] || null;
      const activeView = activeCap ? {
        ...activeDescriptor,
        source: activeCap.source,
        category: activeCap.category,
        kind: activeCap.kind,
        fetchedCount: activeCap.fetchedCount,
        indexVersion: activeCap.indexVersion,
        totalRanked: activeCap.totalRanked,
        publishedAt: activeCap.publishedAt,
      } : activeDescriptor;

      useEffect(() => {
        if (data && !capabilities[capKey]) {
          const first = CAPS.find((item) => capabilities[item.key]);
          if (first) setCapKey(first.key);
        }
      }, [data, capKey]);

      const filteredRows = useMemo(() => {
        if (!activeCap) return [];
        if (!filters.length) return activeCap.rows;
        return activeCap.rows.filter((row) => (
          (filters.includes('open') && row.open)
          || (filters.includes('chinese') && row.chinese)
        ));
      }, [activeCap, filters]);

      const toggleScope = useCallback((scope) => {
        setFilters((current) => (
          current.includes(scope) ? current.filter((value) => value !== scope) : [...current, scope]
        ));
      }, []);
      const resetFilters = useCallback(() => setFilters([]), []);
      const handleRefresh = useCallback(() => { load(true, false); }, [load]);
      const handleRetry = useCallback(() => {
        setError(null);
        setStatus('loading');
        load(false, true);
      }, [load]);

      if (status === 'loading' && !data) return h(LoadingView, { t });
      if (status === 'error' && !data) {
        return h(FatalView, { t, tf, detail: error || '', onRetry: handleRetry });
      }
      if (!data) return h(LoadingView, { t });

      const summary = data.summary || {};
      const serverWarnings = data.warnings || [];
      const staleFlag = Boolean(
        (data.cache && data.cache.stale)
        || refreshError
        || serverWarnings.some((item) => item.code === 'refresh_failed'),
      );
      const warnings = [];
      if (staleFlag) warnings.push(t('warning.stale'));
      const missingCaps = serverWarnings
        .filter((item) => item.code === 'capability_unavailable' && item.capability)
        .map((item) => t(`cap.${item.capability}`));
      if (missingCaps.length) {
        warnings.push(tf('warning.partial', { caps: missingCaps.join(isZh ? '、' : ', ') }));
      }
      const retainedCaps = serverWarnings
        .filter((item) => item.code === 'capability_retained' && item.capability)
        .map((item) => t(`cap.${item.capability}`));
      if (retainedCaps.length) {
        warnings.push(tf('warning.retainedCaps', { caps: retainedCaps.join(isZh ? '、' : ', ') }));
      }
      if (refreshError) warnings.push(`${t('error.refreshFailed')} ${refreshError}`);
      const uniqueWarnings = Array.from(new Set(warnings));

      const refreshMinutes = Math.max(1, Math.round(refreshSeconds / 60));
      const dailyRefresh = refreshSeconds === 86400;
      const autoTag = dailyRefresh
        ? t('hero.tag.daily')
        : tf('hero.tag.auto', { n: refreshMinutes });
      const autoFootnote = dailyRefresh
        ? t('sync.autoDaily')
        : tf('sync.auto', { n: refreshMinutes });
      const newestDate = (data.sources && data.sources.benchleader && data.sources.benchleader.asOf)
        || (data.sources && data.sources.arena && data.sources.arena.newestPublishDate)
        || null;
      const rowsKey = `${activeDescriptor.key}|${filters.join(',')}`;

      const statCards = [
        { key: 'stat.models', value: summary.uniqueModels, icon: 'sparkles' },
        { key: 'stat.capabilities', value: summary.capabilities, icon: 'layers' },
        { key: 'stat.rows', value: summary.rankRows, icon: 'chart' },
        { key: 'stat.priced', value: summary.pricedModels, icon: 'unlock' },
      ];
      const methods = [
        { icon: 'chart', title: 'footer.method1.title', body: 'footer.method1.body' },
        { icon: 'spark', title: 'footer.method2.title', body: 'footer.method2.body' },
        { icon: 'unlock', title: 'footer.method3.title', body: 'footer.method3.body' },
        { icon: 'refresh', title: 'footer.method4.title', body: 'footer.method4.body' },
      ];

      return h('div', { className: `radar-root${staleFlag ? ' is-stale' : ''}` },
        h('style', null, CSS),
        h('div', { className: 'radar-shell' },
          h('header', { className: 'radar-hero' },
            h('div', { className: 'radar-hero-copy' },
              h('div', { className: 'radar-eyebrow' },
                h('span', { className: 'radar-live-dot' }),
                h('span', null, t('brand.eyebrow'))),
              h('h1', { className: 'radar-h1' },
                h('span', { className: 'radar-h1-main' }, t('brand.h1')),
                h('span', { className: 'radar-h1-tail' }, t('brand.tail'))),
              h('p', { className: 'radar-lead' }, t('brand.description')),
              h('div', { className: 'radar-hero-tags' },
                h('span', { className: 'radar-chip' }, h(Icon, { name: 'sparkles', size: 13 }), t('hero.tag.benchleader')),
                h('span', { className: 'radar-chip' }, h(Icon, { name: 'video', size: 13 }), t('hero.tag.arena')),
                h('span', { className: 'radar-chip' }, h(Icon, { name: 'refresh', size: 13 }), autoTag))),
            h('div', { className: 'radar-sync-card' },
              h('div', { className: 'radar-sync-top' },
                h('div', { className: 'radar-sync-status' },
                  h('span', { className: 'radar-sync-pulse' }, h('span', null)),
                  h('div', null,
                    h('strong', null, t(staleFlag ? 'sync.staleLabel' : 'sync.label')),
                    h('span', null, tf('sync.updated', { time: formatElapsed(data.generatedAt, locale) })))),
                h('button', {
                  type: 'button',
                  className: 'radar-refresh-btn',
                  onClick: handleRefresh,
                  disabled: refreshing,
                  'aria-busy': refreshing,
                },
                refreshing
                  ? h('span', { className: 'radar-spinner', 'aria-hidden': true })
                  : h(Icon, { name: 'refresh', size: 15 }),
                t(refreshing ? 'sync.refreshing' : 'sync.refresh'))),
              h('div', { className: 'radar-sync-foot' },
                h('span', { className: 'radar-chip radar-chip--quiet' },
                  h(Icon, { name: 'clock', size: 12 }),
                  tf('sync.published', { date: outputDate(newestDate) })),
                h('span', { className: 'radar-sync-auto' }, autoFootnote)))),

          h('div', { className: 'radar-summary-line' },
            statCards.map((stat, index) => h(React.Fragment, { key: stat.key },
              index > 0 ? h('span', { className: 'radar-summary-sep', 'aria-hidden': true }) : null,
              h('span', { className: 'radar-summary-item' },
                h(Icon, { name: stat.icon, size: 12 }),
                h('strong', null, formatInteger(stat.value, locale)),
                h('span', null, t(stat.key)))))),

          uniqueWarnings.length ? h('div', { className: 'radar-warnings', role: 'status' },
            uniqueWarnings.map((message) => h('div', { className: 'radar-warning', key: message },
              h(Icon, { name: 'alert', size: 15 }),
              h('span', null, message)))) : null,

          h('section', { className: 'radar-filter-card', 'aria-label': t('filter.capLabel') },
            h('div', { className: 'radar-filter-row' },
              h('div', { className: 'radar-filter-label' },
                h('span', { className: 'radar-filter-title' }, t('filter.capLabel')),
                h('small', null, t('filter.capHint'))),
              h('div', { className: 'radar-cap-clusters' },
                GROUPS.map((group) => {
                  const items = availableCaps.filter((item) => item.group === group.key);
                  if (!items.length) return null;
                  return h('div', { className: 'radar-cap-cluster', key: group.key },
                    h('span', { className: 'radar-cluster-label' }, t(group.labelKey)),
                    items.map((item) => {
                      const active = item.key === activeDescriptor.key;
                      return h('button', {
                        key: item.key,
                        type: 'button',
                        className: `radar-pill${active ? ' is-active' : ''}`,
                        'aria-pressed': active,
                        title: t(`cap.${item.key}.desc`),
                        onClick: () => setCapKey(item.key),
                      },
                      h(Icon, { name: item.icon, size: 15 }),
                      h('span', null, t(`cap.${item.key}`)));
                    }));
                }))),
            h('div', { className: 'radar-filter-divider' }),
            h('div', { className: 'radar-filter-row radar-filter-row--scope' },
              h('div', { className: 'radar-filter-label' },
                h('span', { className: 'radar-filter-title' }, t('filter.scopeLabel')),
                h('small', null, t('filter.scopeHint'))),
              h('div', { className: 'radar-scope-cluster' },
                h('button', {
                  type: 'button',
                  className: `radar-scope-pill${filters.length === 0 ? ' is-active' : ''}`,
                  'aria-pressed': filters.length === 0,
                  onClick: resetFilters,
                }, h(Icon, { name: 'layers', size: 15 }), h('span', null, t('scope.all'))),
                h('button', {
                  type: 'button',
                  className: `radar-scope-pill${filters.includes('open') ? ' is-active' : ''}`,
                  'aria-pressed': filters.includes('open'),
                  onClick: () => toggleScope('open'),
                },
                h(Icon, { name: 'unlock', size: 15 }),
                h('span', null, t('scope.open')),
                filters.includes('open') ? h(Icon, { name: 'check', size: 13 }) : null),
                h('button', {
                  type: 'button',
                  className: `radar-scope-pill${filters.includes('chinese') ? ' is-active' : ''}`,
                  'aria-pressed': filters.includes('chinese'),
                  onClick: () => toggleScope('chinese'),
                },
                h(Icon, { name: 'flag', size: 15 }),
                h('span', null, t('scope.chinese')),
                filters.includes('chinese') ? h(Icon, { name: 'check', size: 13 }) : null)),
              h('div', { className: 'radar-filter-spacer' }),
              h('span', {
                className: 'radar-hit-count', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true',
              }, tf('filter.result', { n: filteredRows.length })),
              filters.length ? h('button', {
                type: 'button', className: 'radar-clear-btn', onClick: resetFilters,
              }, h(Icon, { name: 'close', size: 13 }), t('filter.reset')) : null)),

          h(RankingChart, {
            t, tf, rows: filteredRows, cap: activeView, totalRanked: activeCap ? activeCap.totalRanked : 0,
            publishedAt: activeCap ? activeCap.publishedAt : null, locale, isZh, resetKey: rowsKey,
            onReset: resetFilters,
          }),

          h(ParetoCard, {
            t, tf, cap: activeView, rows: filteredRows, filters,
            onSelectCap: setCapKey, onClearFilters: resetFilters, locale, isZh,
            totalRanked: activeCap ? activeCap.totalRanked : 0,
            publishedAt: activeCap ? activeCap.publishedAt : null,
          }),

          h('div', { className: 'radar-method-grid' },
            methods.map((method) => h('article', { className: 'radar-method', key: method.title },
              h('div', { className: 'radar-method-head' },
                h('span', { className: 'radar-method-icon' }, h(Icon, { name: method.icon, size: 16 })),
                h('h3', null, t(method.title))),
              h('p', null, t(method.body))))),

          h('footer', { className: 'radar-footer' },
            h('div', { className: 'radar-source-links' },
              h('span', { className: 'radar-source-label' }, t('footer.sources')),
              h('a', {
                href: (data.sources.benchleader && data.sources.benchleader.leaderboardUrl) || 'https://www.benchleader.com/leaderboard',
                target: '_blank', rel: 'noreferrer noopener',
              }, h(Icon, { name: 'external', size: 12 }), t('footer.sourceBenchleader')),
              h('a', {
                href: (data.sources.benchleader && data.sources.benchleader.methodologyUrl) || 'https://www.benchleader.com/methodology',
                target: '_blank', rel: 'noreferrer noopener',
              }, h(Icon, { name: 'external', size: 12 }), t('footer.sourceBenchleaderMethod')),
              h('a', {
                href: (data.sources.arena && data.sources.arena.leaderboardUrl) || 'https://arena.ai/leaderboard',
                target: '_blank', rel: 'noreferrer noopener',
              }, h(Icon, { name: 'external', size: 12 }), t('footer.sourceArena')),
              h('a', {
                href: (data.sources.arena && data.sources.arena.datasetUrl) || 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset',
                target: '_blank', rel: 'noreferrer noopener',
              }, h(Icon, { name: 'external', size: 12 }), t('footer.sourceDataset'))),
            h('p', { className: 'radar-disclaimer' }, t('footer.disclaimer')))));
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => {
          const disposeEn = ctx.locale.register(NS, 'en', EN);
          const disposeZh = ctx.locale.register(NS, 'zh', ZH);
          return () => {
            disposeZh();
            disposeEn();
          };
        });

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'ai-model-radar',
          order: 20,
          label: () => ctx.locale.bind(NS)('sidebar.label'),
        }, SidebarIcon));

        ctx.slots.inject('sidebar.panellist.trailing', () => ctx.slots.register({
          name: 'sidebar.panellist.trailing',
          id: 'ai-model-radar',
          order: 20,
        }, function AiModelRadarTrailing(props) {
          return h(SidebarTrailing, { ...props, label: ctx.locale.bind(NS)('sidebar.live') });
        }));

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'ai-model-radar',
        }, function AiModelRadarPanel() {
          return h(RadarPage, { ctx });
        }));
      },
    };
  },
});
