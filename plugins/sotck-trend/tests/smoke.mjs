import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import {
  fetchQuotes, searchSecurities, fetchKline, fetchTrends, secidToSymbol, computeMarketStatus, parseTencentKlineJson,
} from '../lib/data.js'
import { extractRawCandidates, recognizeStocksFromPng } from '../lib/ocr.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const results = []
async function check(name, fn) {
  const t0 = Date.now()
  try {
    await fn()
    results.push({ name, ok: true, ms: Date.now() - t0 })
    console.log(`PASS ${name} (${Date.now() - t0}ms)`)
  } catch (err) {
    results.push({ name, ok: false, ms: Date.now() - t0, err })
    console.error(`FAIL ${name}:`, err)
  }
}

// 0. 语法检查
await check('syntax: client.js & index.js parse cleanly', () => {
  execFileSync(process.execPath, ['--check', path.join(root, 'client.js')])
  execFileSync(process.execPath, ['--check', path.join(root, 'index.js')])
})

// 1. 指标算法精度（从 client.js 抽取纯函数段执行，确保测试的就是线上运行的实现）
await check('indicators: MA/BOLL/MACD/KDJ/RSI math', () => {
  const src = fs.readFileSync(path.join(root, 'client.js'), 'utf8')
  const m = src.match(/\/\/ === TECHNICAL_INDICATORS_START ===([\s\S]*?)\/\/ === TECHNICAL_INDICATORS_END ===/)
  assert.ok(m, 'indicator section not found')
  const { calcMA, calcBOLL, calcMACD, calcKDJ, calcRSI } = new Function(`${m[1]}; return { calcMA, calcBOLL, calcMACD, calcKDJ, calcRSI }`)()

  const ma = calcMA([1, 2, 3, 4, 5], 3)
  assert.deepEqual(ma, [null, null, 2, 3, 4])

  const flatBars = Array.from({ length: 40 }, () => ({ open: 10, close: 10, high: 10, low: 10, volume: 100 }))
  const boll = calcBOLL(flatBars, 20, 2)
  assert.equal(boll.mid[39], 10)
  assert.equal(boll.upper[39], 10)
  assert.equal(boll.lower[39], 10)

  const riseBars = Array.from({ length: 60 }, (_, i) => ({ open: 10 + i, close: 10 + i, high: 10.5 + i, low: 9.8 + i, volume: 100 + i }))
  const macd = calcMACD(riseBars)
  assert.ok(macd.dif[59] > 0, 'DIF should be positive on steady uptrend')
  assert.ok(macd.dea[59] > 0, 'DEA should be positive on steady uptrend')

  const kdj = calcKDJ(riseBars, 9)
  assert.ok(kdj.k[59] > 80 && kdj.k[59] <= 100, `KDJ K out of range: ${kdj.k[59]}`)
  assert.ok(kdj.d[59] > 50, 'KDJ D should rise')

  const rsi = calcRSI(riseBars.map(b => b.close), 6)
  assert.ok(rsi[59] > 95, `RSI on monotonic rise should approach 100, got ${rsi[59]}`)
})

await check('watchlist: drag reorder helper preserves items & order', () => {
  const src = fs.readFileSync(path.join(root, 'client.js'), 'utf8')
  const m = src.match(/\/\/ === WATCHLIST_ORDER_START ===([\s\S]*?)\/\/ === WATCHLIST_ORDER_END ===/)
  assert.ok(m, 'watchlist order section not found')
  const { reorderWatchlist } = new Function(`${m[1]}; return { reorderWatchlist }`)()
  const list = [{ secid: '1.600519' }, { secid: '0.300750' }, { secid: '0.159855' }]
  const movedTop = reorderWatchlist(list, '0.159855', 0)
  assert.deepEqual(movedTop.map(x => x.secid), ['0.159855', '1.600519', '0.300750'])
  const movedMid = reorderWatchlist(list, '1.600519', 1)
  assert.deepEqual(movedMid.map(x => x.secid), ['0.300750', '1.600519', '0.159855'])
  const unchanged = reorderWatchlist(list, '1.600519', 0)
  assert.equal(unchanged, list, 'unchanged order should return same reference')
})

await check('cost lines: resolveCostLines current/all/custom & cost highlight flag', () => {
  const src = fs.readFileSync(path.join(root, 'client.js'), 'utf8')
  const m = src.match(/\/\/ === COST_LINES_START ===([\s\S]*?)\/\/ === COST_LINES_END ===/)
  assert.ok(m, 'cost lines section not found')
  const pal = "const COST_PALETTE = ['#2563eb', '#f97316', '#8b5cf6'];\n"
  const { resolveCostLines, hasCostValue, calcCostAmountStats } = new Function(`${pal}${m[1]}; return { resolveCostLines, hasCostValue, calcCostAmountStats }`)()
  const list = [
    { secid: '1.600519', code: '600519', name: '贵州茅台', cost: 1500 },
    { secid: '0.300750', code: '300750', name: '宁德时代', cost: 200 },
    { secid: '0.159855', code: '159855', name: '影视ETF银华' },
  ]
  assert.equal(hasCostValue(list[0]), true)
  assert.equal(hasCostValue(list[2]), false)
  assert.equal(hasCostValue({ cost: 0 }), false)
  assert.equal(hasCostValue({ cost: -5 }), false)

  const cur = resolveCostLines(list, '0.300750', { costLinesOn: true, costLinesMode: 'current' })
  assert.equal(cur.length, 1)
  assert.equal(cur[0].cost, 200)

  const all = resolveCostLines(list, '0.300750', { costLinesOn: true, costLinesMode: 'all' })
  assert.equal(all.length, 2)
  assert.notEqual(all[0].color, all[1].color, 'multiple cost lines get distinct colors')
  assert.equal(all[0].amount, undefined, 'amount omitted by default')
  const withAmt = resolveCostLines([{ secid: '1.600519', code: '600519', name: '贵州茅台', cost: 1500, amount: 50000 }], '1.600519', { costLinesOn: true, costLinesMode: 'current' })
  assert.equal(withAmt[0].amount, 50000, 'optional amount passed through when filled')
  const zeroAmt = resolveCostLines([{ secid: '1.600519', code: '600519', name: '贵州茅台', cost: 1500, amount: 0 }], '1.600519', { costLinesOn: true, costLinesMode: 'current' })
  assert.equal(zeroAmt[0].amount, undefined, 'non-positive amount ignored')
  const upStat = calcCostAmountStats(1.0, 50000, 1.1)
  assert.ok(Math.abs(upStat.marketValue - 55000) < 1e-6 && Math.abs(upStat.pnlMoney - 5000) < 1e-6 && Math.abs(upStat.pnlPct - 10) < 1e-9, 'amount principal scales with live price')
  const downStat = calcCostAmountStats(1.0, 50000, 0.8)
  assert.ok(Math.abs(downStat.marketValue - 40000) < 1e-6 && Math.abs(downStat.pnlMoney + 10000) < 1e-6 && Math.abs(downStat.pnlPct + 20) < 1e-9, 'downside amount & pnl money tracked')
  const multiQ = resolveCostLines(list, '0.300750', { costLinesOn: true, costLinesMode: 'all' }, { '1.600519': { price: 1600 }, '0.300750': { price: 220 } })
  assert.equal(multiQ[0].price, 1600, 'each cost line carries its own stock live price')
  assert.equal(multiQ[1].price, 220, 'multi-stock cost lines not bound to selected chart price')

  const custom = resolveCostLines(list, '0.300750', { costLinesOn: true, costLinesMode: 'custom', costLineSelected: ['0.159855', '1.600519'] })
  assert.deepEqual(custom.map(c => c.cost), [1500])

  const off = resolveCostLines(list, '0.300750', { costLinesOn: false, costLinesMode: 'all' })
  assert.equal(off.length, 0)
})

await check('utils: secid mapping & market status', () => {
  assert.equal(secidToSymbol('1.600519'), 'sh600519')
  assert.equal(secidToSymbol('0.159855'), 'sz159855')
  assert.equal(secidToSymbol('0.920001'), 'bj920001')
  // 北京时间 2026-12-28（周一）10:50
  const ts = Date.parse('2026-12-28T02:50:00Z')
  assert.equal(computeMarketStatus(new Date(ts)), '交易中')
  const tsNoon = Date.parse('2026-12-28T04:00:00Z')
  assert.equal(computeMarketStatus(new Date(tsNoon)), '午间休市')
  const tsNight = Date.parse('2026-12-28T09:00:00Z')
  assert.equal(computeMarketStatus(new Date(tsNight)), '已收盘')
})

// 2. 实时行情
let quotes = []
await check('live: fetchQuotes for stock/ETF/BJ/index', async () => {
  quotes = await fetchQuotes(['1.600519', '0.159855', '0.920001', '0.000001'])
  assert.equal(quotes.length, 4)
  const moutai = quotes.find(q => q.secid === '1.600519')
  const etf = quotes.find(q => q.secid === '0.159855')
  assert.ok(moutai && moutai.price > 500, '茅台价格异常: ' + JSON.stringify(moutai))
  assert.ok(etf && etf.price > 0.1 && etf.price < 10, 'ETF价格异常: ' + JSON.stringify(etf))
  assert.ok(etf.typeLabel === 'ETF')
  assert.ok(etf.quoteTime && /^\d{4}-\d{2}-\d{2}/.test(etf.quoteTime))
  assert.ok(etf.turnoverRate !== null && etf.amplitude !== null)
  console.log('  sample ETF:', JSON.stringify({ price: etf.price, preClose: etf.preClose, change: etf.change, pct: etf.pctChange, high: etf.high, low: etf.low, open: etf.open, turnover: etf.turnoverRate, vol: etf.volumeHand, amount: etf.amountYuan, capYi: etf.totalCapYi, amp: etf.amplitude, t: etf.quoteTime }))
})

await check('live: search by name, code, pinyin', async () => {
  const r1 = await searchSecurities('贵州茅台')
  assert.ok(r1.some(x => x.secid === '1.600519'), '名称搜索未找到茅台')
  const r2 = await searchSecurities('600519')
  assert.ok(r2.length && r2[0].secid === '1.600519')
  const r3 = await searchSecurities('159855')
  assert.ok(r3.some(x => x.code === '159855'))
  const r4 = await searchSecurities('gzmt')
  assert.ok(r4.some(x => x.secid === '1.600519'), '拼音首字母搜索未找到茅台')
})

await check('live: kline day/week/month OHLC validity (non-empty bars)', async () => {
  for (const p of ['day', 'week', 'month']) {
    const res = await fetchKline('1.600519', p, 1)
    assert.ok(res.bars.length > 100, `${p} K线数量不足: ${res.bars.length}`)
    const last = res.bars[res.bars.length - 1]
    assert.ok(last.high >= last.open && last.high >= last.close && last.low <= last.open && last.low <= last.close, 'OHLC 关系错误: ' + JSON.stringify(last))
    console.log(`  ${p}: bars=${res.bars.length}, last=${JSON.stringify(last)}, source=${res.source}`)
  }
})

await check('live: intraday trends (分时)', async () => {
  const res = await fetchTrends('0.159855')
  assert.ok(res.preClose > 0, 'preClose missing')
  assert.ok(res.points.length > 40, '分时点数过少: ' + res.points.length)
  assert.equal(res.points[0].time, '09:30')
  assert.ok(res.points.every(p => Number.isFinite(p.price) && Number.isFinite(p.avgPrice)))
  console.log(`  trends: points=${res.points.length}, preClose=${res.preClose}, last=${JSON.stringify(res.points[res.points.length - 1])}, source=${res.source}`)
})

await check('kline fallback: Tencent qfqweek/qfqmonth/bfq keys parsed correctly', () => {
  const row = ['2026-12-28', '1500', '1530', '1550', '1490', '10000']
  assert.equal(parseTencentKlineJson({ data: { sh600519: { qfqweek: [row] } } }, 'sh600519', 'week', 1).length, 1)
  assert.equal(parseTencentKlineJson({ data: { sh600519: { qfqmonth: [row] } } }, 'sh600519', 'month', 1).length, 1)
  assert.equal(parseTencentKlineJson({ data: { sh600519: { week: [row] } } }, 'sh600519', 'week', 0).length, 1)
  assert.equal(parseTencentKlineJson({ data: { sh600519: { day: [row] } } }, 'sh600519', 'day', 0)[0].close, 1530)
  assert.equal(parseTencentKlineJson({ data: { sh600519: { qfqweek: [] } } }, 'sh600519', 'week', 1).length, 0)
})

await check('prefetch: plan priority, dedup & freshness TTL logic', () => {
  const src = fs.readFileSync(path.join(root, 'client.js'), 'utf8')
  const m = src.match(/\/\/ === CHART_PREFETCH_LOGIC_START ===([\s\S]*?)\/\/ === CHART_PREFETCH_LOGIC_END ===/)
  assert.ok(m, 'chart prefetch section not found')
  const { chartCacheKey, chartFreshTtlMs, isChartEntryFresh, buildPrefetchPlan } = new Function(`${m[1]}; return { chartCacheKey, chartFreshTtlMs, isChartEntryFresh, buildPrefetchPlan }`)()

  assert.equal(chartCacheKey('1.600519', 'minute', 1), '1.600519|minute')
  assert.equal(chartCacheKey('1.600519', 'day', 1), '1.600519|day|1')
  assert.notEqual(chartCacheKey('1.600519', 'day', 1), chartCacheKey('1.600519', 'day', 0))

  const plan = buildPrefetchPlan(['1.600519', '0.300750', '0.159855'], '0.300750', 'day', 1)
  assert.equal(plan[0].key, '0.300750|day|1', '当前选中股当前周期排第一')
  const firstFive = plan.slice(0, 5).map(p => `${p.secid}|${p.period}`)
  for (const p of ['day', 'minute', 'week', 'month']) {
    assert.ok(firstFive.includes(`0.300750|${p}`), `当前选中股的全周期应优先于其他自选股的普通预取: 缺 ${p}`)
  }
  const keys = plan.map(p => p.key)
  assert.equal(new Set(keys).size, keys.length, '预取计划不能重复')
  for (const s of ['1.600519', '0.300750', '0.159855']) {
    for (const p of ['day', 'minute']) assert.ok(keys.includes(chartCacheKey(s, p, 1)), `缺少预取 ${s} ${p}`)
  }
  assert.ok(keys.includes('0.300750|week|1') && keys.includes('0.300750|month|1'), '当前选中股应有周/月预取')

  assert.ok(chartFreshTtlMs('minute', true) < chartFreshTtlMs('minute', false), '交易时段分时 TTL 应更短')
  const entry = { bars: [{ close: 10 }], trends: [], updatedAt: 100000 }
  assert.equal(isChartEntryFresh(entry, 'day', 105000, true), true)
  assert.equal(isChartEntryFresh(entry, 'day', 100000 + chartFreshTtlMs('day', true) + 1, true), false)
  assert.equal(isChartEntryFresh({ bars: [], trends: [], updatedAt: 100000 }, 'day', 101000, true), false)
  assert.equal(isChartEntryFresh({ bars: [], trends: [{ price: 1 }], updatedAt: 100000 }, 'minute', 101000, true), true)
})

await check('ocr: code-only extraction ignores names & decimals', () => {
  const lines = [
    '贵 州 茅 台 1 59855 影视 ETF 银华',
    '300750 宁德时代',
    '000001 平安银行',
    '绿色电力 涨幅 2.35% 绿色电力ETF 159855',
    '价格 1234.56 最高 1532.88 编号 12345678 日期 2026.12.28',
  ]
  const raw = extractRawCandidates(lines, lines.join('\n'))
  assert.ok(!('names' in raw) || !raw.names || raw.names.length === 0, '不应再产出名称候选')
  const codes = raw.codes.map(c => c.code)
  assert.ok(codes.includes('159855'), '未合并拆开的 ETF 代码 159855: ' + codes.join(','))
  assert.ok(codes.includes('300750'), '未提取 300750')
  assert.ok(codes.includes('000001'), '未提取 000001')
  assert.ok(!codes.includes('123456'), '不应从 8 位长数字或小数里截出代码 123456')
  assert.ok(!codes.includes('202612') && !codes.includes('123488'), '不应从小数日期或跨小数拼接数字')
})

await check('ocr: name-only image yields 0 fuzzy matches, code+name image yields exact code only', async () => {
  const nameOnlyPng = process.env.OCR_NAME_ONLY_PNG
  const mixedPng = process.env.OCR_MIXED_CODE_PNG
  if (!nameOnlyPng || !mixedPng || !fs.existsSync(nameOnlyPng) || !fs.existsSync(mixedPng)) {
    console.log('  skip: OCR_NAME_ONLY_PNG / OCR_MIXED_CODE_PNG not provided')
    return
  }
  const onlyRes = await recognizeStocksFromPng(fs.readFileSync(nameOnlyPng))
  console.log('  name-only OCR text:', onlyRes.rawText.replace(/\s+/g, ' ').trim(), '| candidates:', onlyRes.candidates.length)
  assert.equal(onlyRes.candidates.length, 0, '纯“绿色电力”文字不应匹配出电力指数或任何标的')

  const mixedRes = await recognizeStocksFromPng(fs.readFileSync(mixedPng))
  console.log('  code+name OCR text:', mixedRes.rawText.replace(/\s+/g, ' ').trim(), '| candidates:', mixedRes.candidates.map(c => c.code + ' ' + c.name).join(','))
  assert.ok(mixedRes.candidates.some(c => c.code === '600519' && c.secid === '1.600519'), '混合图中的 600519 必须精确导入')
  assert.ok(mixedRes.candidates.every(c => c.matchedBy === 'code' && c.code === '600519'), '混合图中除 600519 外不应多出任何模糊匹配标的')
})

await check('ocr: end-to-end WinRT OCR on rendered image -> verified stocks', async () => {
  const testPng = process.env.OCR_TEST_PNG
  if (!testPng || !fs.existsSync(testPng)) {
    console.log('  skip: OCR_TEST_PNG not provided')
    return
  }
  const buf = fs.readFileSync(testPng)
  const res = await recognizeStocksFromPng(buf)
  console.log('  OCR text:', res.rawText.replace(/\s+/g, ' ').slice(0, 160))
  console.log('  resolved candidates:', res.candidates.map(c => `${c.code} ${c.name} (${c.secid})`).join(', '))
  assert.ok(res.candidates.some(c => c.code === '600519'), '端到端 OCR 未识别并验证 600519')
  assert.ok(res.candidates.some(c => c.code === '300750'), '端到端 OCR 未识别并验证 300750')
  assert.ok(res.candidates.some(c => c.code === '159855'), '端到端 OCR 未识别并验证 159855')
})

const failed = results.filter(r => !r.ok)
console.log(`\nSUMMARY: ${results.length - failed.length}/${results.length} passed`)
if (failed.length) process.exitCode = 1
