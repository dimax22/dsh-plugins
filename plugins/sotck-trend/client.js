/* sotck-trend 浏览器半入口（DSH ModuleLoader 闭包格式，无需任何构建步骤）。
 *
 * 适配 DeepSeek Harness 0.3.x（本机 0.3.0-rc.5）：
 * - 通过 window.__ModuleLoader__.load 注册客户端模块，工厂内 require('react')（平台共享模块）。
 * - 向 `sidebar.panellist` 注册左侧栏入口（id 与 `main` 的 key 一致，点击自动切换主面板）。
 * - 向 `main` 注册主面板组件：左侧自选列表 + 右侧基础信息卡 + K线 + 副图指标。
 */
window.__ModuleLoader__.load({
  id: 'sotck-trend',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef, useMemo, useCallback } = React

    const PANEL_ID = 'sotck-trend'
    const API = '/api/sotck-trend'
    const LS_PREFS = 'dsh.sotck-trend.prefs.v1'
    const LS_WATCHLIST = 'dsh.sotck-trend.watchlist.v1'
    const LS_SELECTED = 'dsh.sotck-trend.selected.v1'

    const UP_COLOR = '#e5484d' // A股惯例：红涨
    const DOWN_COLOR = '#18a058' // 绿跌
    const UP_BG = 'rgba(229, 72, 77, 0.13)'
    const DOWN_BG = 'rgba(24, 160, 88, 0.13)'

    const MA_DEFS = [
      { key: 'MA5', label: 'MA5', period: 5, color: '#f59e0b' },
      { key: 'MA10', label: 'MA10', period: 10, color: '#3b82f6' },
      { key: 'MA20', label: 'MA20', period: 20, color: '#a855f7' },
      { key: 'MA60', label: 'MA60', period: 60, color: '#6366f1' },
    ]
    const BOLL_DEF = { upper: '#0ea5e9', mid: '#ca8a04', lower: '#0d9488' }

    const PERIOD_OPTIONS = [
      { key: 'minute', label: '分时' },
      { key: 'day', label: '日K' },
      { key: 'week', label: '周K' },
      { key: 'month', label: '月K' },
    ]
    const SUB_OPTIONS = [
      { key: 'macd', label: 'MACD' },
      { key: 'vol', label: '成交量' },
      { key: 'kdj', label: 'KDJ' },
      { key: 'rsi', label: 'RSI' },
    ]

    const DEFAULT_PREFS = {
      period: 'day',
      ma: ['MA5', 'MA10', 'MA20'],
      boll: false,
      subIndicator: 'macd',
      fq: 1,
      autoRefresh: true,
      sortBy: 'default',
      costLinesOn: true,
      costLinesMode: 'current',
      costLineSelected: [],
    }

    const COST_PALETTE = ['#2563eb', '#f97316', '#8b5cf6', '#ec4899', '#14b8a6', '#d97706', '#06b6d4']

    const DEFAULT_WATCHLIST = [
      { secid: '1.600519', code: '600519', name: '贵州茅台', typeLabel: '沪A' },
      { secid: '0.300750', code: '300750', name: '宁德时代', typeLabel: '深A' },
      { secid: '0.159855', code: '159855', name: '影视ETF银华', typeLabel: 'ETF' },
    ]

    // === TECHNICAL_INDICATORS_START ===
    function calcMA(values, period) {
      const out = new Array(values.length).fill(null)
      let sum = 0
      for (let i = 0; i < values.length; i++) {
        sum += values[i]
        if (i >= period) sum -= values[i - period]
        if (i >= period - 1) out[i] = sum / period
      }
      return out
    }

    function calcEMA(values, period) {
      const out = new Array(values.length).fill(null)
      if (!values.length) return out
      const k = 2 / (period + 1)
      let prev = values[0]
      out[0] = prev
      for (let i = 1; i < values.length; i++) {
        prev = values[i] * k + prev * (1 - k)
        out[i] = prev
      }
      return out
    }

    function calcBOLL(bars, period = 20, mult = 2) {
      const closes = bars.map(b => b.close)
      const mid = calcMA(closes, period)
      const upper = new Array(bars.length).fill(null)
      const lower = new Array(bars.length).fill(null)
      for (let i = period - 1; i < bars.length; i++) {
        const m = mid[i]
        let sq = 0
        for (let j = i - period + 1; j <= i; j++) sq += (closes[j] - m) * (closes[j] - m)
        const sd = Math.sqrt(sq / period)
        upper[i] = m + mult * sd
        lower[i] = m - mult * sd
      }
      return { mid, upper, lower }
    }

    function calcMACD(bars, fast = 12, slow = 26, signal = 9) {
      const closes = bars.map(b => b.close)
      const emaFast = calcEMA(closes, fast)
      const emaSlow = calcEMA(closes, slow)
      const dif = closes.map((_, i) => emaFast[i] - emaSlow[i])
      const dea = calcEMA(dif, signal)
      const macd = dif.map((d, i) => 2 * (d - dea[i]))
      return { dif, dea, macd }
    }

    function calcKDJ(bars, n = 9) {
      const k = new Array(bars.length).fill(null)
      const d = new Array(bars.length).fill(null)
      const j = new Array(bars.length).fill(null)
      let prevK = 50, prevD = 50
      for (let i = 0; i < bars.length; i++) {
        const start = Math.max(0, i - n + 1)
        let hh = -Infinity, ll = Infinity
        for (let p = start; p <= i; p++) {
          if (bars[p].high > hh) hh = bars[p].high
          if (bars[p].low < ll) ll = bars[p].low
        }
        const rsv = hh > ll ? ((bars[i].close - ll) / (hh - ll)) * 100 : 50
        const kv = (2 / 3) * prevK + (1 / 3) * rsv
        const dv = (2 / 3) * prevD + (1 / 3) * kv
        k[i] = kv; d[i] = dv; j[i] = 3 * kv - 2 * dv
        prevK = kv; prevD = dv
      }
      return { k, d, j }
    }

    function calcRSI(closes, period) {
      const out = new Array(closes.length).fill(null)
      let avgGain = 0, avgLoss = 0
      for (let i = 1; i < closes.length; i++) {
        const diff = closes[i] - closes[i - 1]
        const gain = diff > 0 ? diff : 0
        const loss = diff < 0 ? -diff : 0
        avgGain = (avgGain * (period - 1) + gain) / period
        avgLoss = (avgLoss * (period - 1) + loss) / period
        if (i >= period) out[i] = avgGain + avgLoss === 0 ? 50 : (100 * avgGain) / (avgGain + avgLoss)
      }
      return out
    }
    // === TECHNICAL_INDICATORS_END ===

    /* ---------- 本地持久化 ---------- */
    function loadPrefs() {
      try {
        const raw = JSON.parse(localStorage.getItem(LS_PREFS) || 'null')
        if (!raw || typeof raw !== 'object') return { ...DEFAULT_PREFS }
        const merged = { ...DEFAULT_PREFS, ...raw }
        if (!['minute', 'day', 'week', 'month'].includes(merged.period)) merged.period = 'day'
        if (!Array.isArray(merged.ma)) merged.ma = DEFAULT_PREFS.ma.slice()
        merged.ma = merged.ma.filter(k => MA_DEFS.some(d => d.key === k))
        merged.boll = Boolean(merged.boll)
        if (!['macd', 'vol', 'kdj', 'rsi'].includes(merged.subIndicator)) merged.subIndicator = 'macd'
        if (![0, 1].includes(merged.fq)) merged.fq = 1
        merged.autoRefresh = merged.autoRefresh !== false
        merged.costLinesOn = merged.costLinesOn !== false
        if (!['current', 'all', 'custom'].includes(merged.costLinesMode)) merged.costLinesMode = 'current'
        if (!Array.isArray(merged.costLineSelected)) merged.costLineSelected = []
        return merged
      } catch {
        return { ...DEFAULT_PREFS }
      }
    }

    function loadWatchlist() {
      try {
        const raw = JSON.parse(localStorage.getItem(LS_WATCHLIST) || 'null')
        if (Array.isArray(raw)) {
          return raw.filter(it => it && /^\d\.\d{6}$/.test(it.secid) && it.code)
        }
      } catch { /* ignore */ }
      return DEFAULT_WATCHLIST.slice()
    }

    // === WATCHLIST_ORDER_START ===
    // targetIndex 是「移除被拖动项之后」的插入下标
    function reorderWatchlist(list, secid, targetIndex) {
      const from = list.findIndex(w => w.secid === secid)
      if (from < 0) return list
      const next = list.filter(w => w.secid !== secid)
      const idx = Math.max(0, Math.min(next.length, targetIndex))
      next.splice(idx, 0, list[from])
      let same = next.length === list.length
      for (let i = 0; same && i < list.length; i++) if (next[i].secid !== list[i].secid) same = false
      return same ? list : next
    }
    // === WATCHLIST_ORDER_END ===

    /* ---------- 格式化 ---------- */
    function priceDigits(item) {
      if (!item) return 2
      if (item.typeLabel === 'ETF' || item.typeLabel === '基金' || item.typeLabel === 'LOF') return 3
      if (item.preClose && item.preClose < 5) return 3
      return 2
    }

    // === COST_LINES_START ===
    function hasCostValue(item) {
      return !!(item && typeof item.cost === 'number' && Number.isFinite(item.cost) && item.cost > 0)
    }

    function resolveCostLines(watchlist, selectedSecid, settings, quotesMap) {
      if (!settings || !settings.costLinesOn) return []
      const withCost = (watchlist || []).filter(hasCostValue)
      const mode = settings.costLinesMode
      const checked = Array.isArray(settings.costLineSelected) ? settings.costLineSelected : []
      let picked = withCost
      if (mode === 'current') picked = withCost.filter(w => w.secid === selectedSecid)
      else if (mode === 'custom') picked = withCost.filter(w => checked.includes(w.secid))
      return picked.map((w, i) => ({
        secid: w.secid,
        name: w.name || w.code,
        cost: w.cost,
        price: (quotesMap && quotesMap[w.secid] && quotesMap[w.secid].price > 0) ? quotesMap[w.secid].price : null,
        amount: (typeof w.amount === 'number' && Number.isFinite(w.amount) && w.amount > 0) ? w.amount : undefined,
        color: COST_PALETTE[i % COST_PALETTE.length],
      }))
    }

    // amount 为按成本价买入的投入本金；当前金额（市值）与盈亏金额随现价实时波动
    function calcCostAmountStats(cost, amount, price) {
      if (!(typeof cost === 'number' && cost > 0) || !(typeof amount === 'number' && amount > 0)) return null
      const p = (typeof price === 'number' && Number.isFinite(price) && price > 0) ? price : cost
      const marketValue = amount * (p / cost)
      const pnlMoney = marketValue - amount
      const pnlPct = ((p - cost) / cost) * 100
      return { principal: amount, marketValue, pnlMoney, pnlPct, shares: amount / cost }
    }
    // === COST_LINES_END ===

    /* ---------- 成本线编辑弹窗 ---------- */
    function CostModal({ item, quote, onSave, onClose }) {
      const digits = priceDigits(quote || item)
      const [val, setVal] = useState(item && item.cost > 0 ? String(item.cost) : '')
      const [amtVal, setAmtVal] = useState(item && item.amount > 0 ? String(item.amount) : '')
      const [err, setErr] = useState('')
      const inputRef = useRef(null)
      useEffect(() => {
        if (inputRef.current) { inputRef.current.focus(); inputRef.current.select() }
      }, [])
      const num = Number(val)
      const valid = val.trim() !== '' && Number.isFinite(num) && num > 0
      const amtTrim = amtVal.trim()
      const amtNum = Number(amtTrim)
      const amtValid = amtTrim === '' || (Number.isFinite(amtNum) && amtNum > 0)
      const price = quote && quote.price ? quote.price : null
      const pnlPct = valid && price ? ((price - num) / num) * 100 : null
      const amtStats = valid && amtTrim !== '' && amtValid ? calcCostAmountStats(num, amtNum, price) : null
      const submit = () => {
        if (!valid) { setErr('请输入大于 0 的有效成本价格'); return }
        if (!amtValid) { setErr('金额需大于 0（也可以留空不填，不填则不显示）'); return }
        const cleanAmt = amtTrim === '' ? null : Math.round(amtNum * 100) / 100
        onSave(item.secid, Math.round(num * 10000) / 10000, cleanAmt)
        onClose()
      }
      const clearCost = () => {
        onSave(item.secid, null, null)
        onClose()
      }
      return h('div', { className: 'st-modal-backdrop', onMouseDown: e => { if (e.target === e.currentTarget) onClose() } },
        h('div', { className: 'st-modal st-cost-modal', role: 'dialog' },
          h('div', { className: 'st-modal-header' },
            h('h3', { className: 'st-modal-title' }, `设置成本线 · ${item.name || item.code}`),
            h('button', { type: 'button', className: 'st-icon-btn', onClick: onClose }, '×')
          ),
          h('div', { className: 'st-cost-modal-body' },
            h('div', { className: 'st-cost-modal-sub' }, `代码 ${item.code} · 当前价 ${price ? fmtPrice(price, digits) : '--'}`),
            h('label', { className: 'st-cost-input-label' }, '成本价格（每股/每份）'),
            h('div', { className: 'st-cost-input-row' },
              h('input', {
                ref: inputRef,
                type: 'number',
                className: 'st-input',
                step: digits === 3 ? '0.001' : '0.01',
                min: '0',
                placeholder: digits === 3 ? '如 0.735' : '如 1520.00',
                value: val,
                onChange: e => { setVal(e.target.value); setErr('') },
                onKeyDown: e => { if (e.key === 'Enter') submit() },
              }),
              price ? h('button', { type: 'button', className: 'st-btn st-btn-sm', onClick: () => { setVal(price.toFixed(digits)); setErr('') } }, '填入现价') : null
            ),
            h('label', { className: 'st-cost-input-label st-cost-amt-label' }, '投入金额（元，选填，不填则不显示）'),
            h('div', { className: 'st-cost-input-row' },
              h('input', {
                type: 'number',
                className: 'st-input st-cost-amount-input',
                step: 'any',
                min: '0',
                placeholder: '选填，如 50000',
                value: amtVal,
                onChange: e => { setAmtVal(e.target.value); setErr('') },
                onKeyDown: e => { if (e.key === 'Enter') submit() },
              })
            ),
            err ? h('div', { className: 'st-cost-err' }, err) : null,
            amtStats
              ? h('div', { className: 'st-cost-preview' },
                  '当前金额（按现价折算）：', h('b', null, fmtAmountFull(amtStats.marketValue) + ' 元'),
                  h('span', { className: 'st-cost-amt-sub' }, ` · 本金 ${fmtAmountFull(amtStats.principal)} 元`),
                  h('div', { className: 'st-cost-amt-preview', style: { color: colorForDiff(amtStats.pnlMoney) } },
                    `浮动盈亏：${fmtSignedMoney(amtStats.pnlMoney)} 元（${amtStats.pnlPct >= 0 ? '+' : ''}${amtStats.pnlPct.toFixed(2)}%）· 随行情实时变动`)
                )
              : valid && pnlPct !== null ? h('div', { className: 'st-cost-preview' },
                  '按现价估算浮动盈亏：',
                  h('b', { style: { color: colorForDiff(pnlPct) } }, (pnlPct > 0 ? '+' : '') + pnlPct.toFixed(2) + '%（' + (price >= num ? '+' : '') + fmtPrice(price - num, digits) + '）')
                ) : h('div', { className: 'st-cost-preview st-muted-text' }, '保存后左侧该项蓝色高亮，并在上方开启「成本线」的K线/分时图上叠加显示。')
          ),
          h('div', { className: 'st-modal-footer', style: { justifyContent: 'space-between' } },
            item && item.cost > 0
              ? h('button', { type: 'button', className: 'st-btn', onClick: clearCost }, '清除成本')
              : h('span'),
            h('div', { style: { display: 'flex', gap: 10 } },
              h('button', { type: 'button', className: 'st-btn', onClick: onClose }, '取消'),
              h('button', { type: 'button', className: 'st-btn st-btn-primary', onClick: submit }, '保存成本')
            )
          )
        )
      )
    }

    function fmtPrice(v, digits = 2) {
      if (v === null || v === undefined || Number.isNaN(Number(v))) return '--'
      return Number(v).toFixed(digits)
    }

    function hasAmountValue(v) {
      return typeof v === 'number' && Number.isFinite(v) && v > 0
    }

    function fmtAmountFull(v) {
      return Number(v).toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
    }

    function fmtAmountShort(v) {
      if (!hasAmountValue(v)) return ''
      if (v >= 1e8) return (v / 1e8).toFixed(2).replace(/\.?0+$/, '') + '亿'
      if (v >= 1e4) return (v / 1e4).toFixed(2).replace(/\.?0+$/, '') + '万'
      return String(Math.round(v * 100) / 100)
    }

    function fmtSignedMoney(v) {
      const n = Number(v) || 0
      return (n >= 0 ? '+' : '-') + fmtAmountFull(Math.abs(n))
    }

    function fmtYi(yi) {
      if (yi === null || yi === undefined || Number.isNaN(Number(yi))) return '--'
      if (yi >= 10000) return (yi / 10000).toFixed(2) + '万亿'
      return yi.toFixed(2) + '亿'
    }

    function fmtVolumeHand(hand) {
      if (hand === null || hand === undefined || Number.isNaN(Number(hand))) return '--'
      if (hand >= 1e8) return (hand / 1e8).toFixed(2) + '亿手'
      if (hand >= 1e4) return (hand / 1e4).toFixed(2) + '万手'
      return Math.round(hand) + '手'
    }

    function fmtAmountYuan(yuan) {
      if (yuan === null || yuan === undefined || Number.isNaN(Number(yuan))) return '--'
      if (yuan >= 1e8) return (yuan / 1e8).toFixed(2) + '亿'
      return (yuan / 1e4).toFixed(2) + '万'
    }

    function colorForDiff(diff, fallback) {
      if (diff > 0) return UP_COLOR
      if (diff < 0) return DOWN_COLOR
      return fallback || 'inherit'
    }

    function trendBg(diff) {
      if (diff > 0) return UP_BG
      if (diff < 0) return DOWN_BG
      return 'var(--st-layer-2)'
    }

    async function apiGet(path) {
      const res = await fetch(API + path, { headers: { accept: 'application/json' }, cache: 'no-store' })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data || data.ok === false) {
        throw new Error((data && data.error) || `HTTP ${res.status}`)
      }
      return data
    }

    // === CHART_PREFETCH_LOGIC_START ===
    function chartCacheKey(secid, period, fq) {
      return period === 'minute' ? `${secid}|minute` : `${secid}|${period}|${fq}`
    }

    function chartFreshTtlMs(period, marketOpen) {
      if (period === 'minute') return marketOpen ? 8000 : 90000
      if (period === 'day') return marketOpen ? 20000 : 300000
      return marketOpen ? 30000 : 600000
    }

    function isChartEntryFresh(entry, period, nowMs, marketOpen) {
      if (!entry || !(entry.updatedAt > 0)) return false
      const list = period === 'minute' ? entry.trends : entry.bars
      if (!Array.isArray(list) || list.length === 0) return false
      return (nowMs - entry.updatedAt) < chartFreshTtlMs(period, marketOpen)
    }

    /** 纯函数：生成后台预取计划（去重、按点击概率排优先级）。 */
    function buildPrefetchPlan(watchlistSecids, selectedSecid, currentPeriod, fq) {
      const out = []
      const seen = new Set()
      const push = (secid, period) => {
        if (!secid) return
        const p = ['day', 'week', 'month', 'minute'].includes(period) ? period : 'day'
        const key = chartCacheKey(secid, p, fq)
        if (seen.has(key)) return
        seen.add(key)
        out.push({ secid, period: p, fq, key })
      }
      const list = Array.isArray(watchlistSecids) ? watchlistSecids : []
      // 1) 当前选中股的全部周期优先备齐（分时紧跟当前周期之后，用户最可能马上切它）
      const others = ['minute', 'day', 'week', 'month']
      push(selectedSecid, currentPeriod)
      for (const p of others) {
        if (p !== currentPeriod) push(selectedSecid, p)
      }
      // 2) 全部自选股的当前周期（保证当前标签下点任何一只都秒开）
      for (const s of list) push(s, currentPeriod)
      // 3) 全部自选股的日K与分时（最常被切换查看的两类）
      for (const s of list) push(s, 'day')
      for (const s of list) push(s, 'minute')
      return out
    }
    // === CHART_PREFETCH_LOGIC_END ===

    /* ---------- 前端图表缓存（跨组件挂载共享）+ 在途请求合并 ---------- */
    const CHART_CACHE = new Map() // key -> { bars, trends, preClose, source, updatedAt }
    const CHART_INFLIGHT = new Map() // key -> Promise<entry>

    function isMarketSessionNow() {
      const bj = new Date(Date.now() + 8 * 3600 * 1000)
      const day = bj.getUTCDay()
      if (day === 0 || day === 6) return false
      const mins = bj.getUTCHours() * 60 + bj.getUTCMinutes()
      return (mins >= 9 * 60 + 15 && mins <= 11 * 60 + 35) || (mins >= 12 * 60 + 55 && mins <= 15 * 60 + 5)
    }

    function readChartEntry(secid, period, fq) {
      if (!secid) return null
      return CHART_CACHE.get(chartCacheKey(secid, period, fq)) || null
    }

    function hasUsableChartData(entry, period) {
      const list = entry ? (period === 'minute' ? entry.trends : entry.bars) : null
      return Array.isArray(list) && list.length > 0
    }

    function loadChartCached(secid, period, fq, { force = false } = {}) {
      const key = chartCacheKey(secid, period, fq)
      const existing = CHART_CACHE.get(key)
      if (!force && isChartEntryFresh(existing, period, Date.now(), isMarketSessionNow())) {
        return Promise.resolve(existing)
      }
      if (CHART_INFLIGHT.has(key)) return CHART_INFLIGHT.get(key)

      const p = (async () => {
        let entry
        if (period === 'minute') {
          const data = await apiGet(`/trends?secid=${encodeURIComponent(secid)}`)
          entry = { bars: [], trends: data.points || [], preClose: data.preClose, source: data.source || '', updatedAt: Date.now() }
        } else {
          const data = await apiGet(`/kline?secid=${encodeURIComponent(secid)}&period=${period}&fq=${fq}`)
          entry = { bars: data.bars || [], trends: [], source: data.source || '', updatedAt: Date.now() }
        }
        // 放到 Map 末尾作为最近使用
        CHART_CACHE.delete(key)
        CHART_CACHE.set(key, entry)
        // 限制缓存容量（约 400 组，避免长期挂几十个自选股内存膨胀）
        while (CHART_CACHE.size > 400) {
          const oldestKey = CHART_CACHE.keys().next().value
          CHART_CACHE.delete(oldestKey)
        }
        return entry
      })().finally(() => {
        CHART_INFLIGHT.delete(key)
      })
      CHART_INFLIGHT.set(key, p)
      return p
    }

    /* ---------- 图标 ---------- */
    function PanelIcon({ size = 18 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
        style: { display: 'block' },
      },
        h('path', { d: 'M3 3v18h18' }),
        h('path', { d: 'M7 14l4-4 3 3 5-6' }),
        h('path', { d: 'M15 7h4v4' }),
      )
    }

    function PlusIcon() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' },
        h('path', { d: 'M12 5v14M5 12h14' }))
    }

    function ClockCheckIcon() {
      return h('svg', { width: 13, height: 13, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('circle', { cx: 12, cy: 12, r: 9 }),
        h('path', { d: 'M12 7v5l3 2' }))
    }

    function CheckIcon() {
      return h('svg', { width: 12, height: 12, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.6, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('path', { d: 'M5 13l4 4L19 7' }))
    }

    /* ---------- 基础信息卡（参考图布局） ---------- */
    function QuoteHeaderCard({ item, quote, autoRefresh, onToggleAuto, onRefresh, refreshing, onEditCost }) {
      const digits = priceDigits(quote || item)
      const fallbackText = 'var(--st-text)'
      if (!item) {
        return h('section', { className: 'st-card st-quote-card' },
          h('div', { className: 'st-empty-tip' }, '请选择左侧列表中的标的查看详情'))
      }

      const name = (quote && quote.name) || item.name || item.code
      const code = (quote && quote.code) || item.code
      const typeLabel = (quote && quote.typeLabel) || item.typeLabel || ''
      const change = quote ? quote.change : 0
      const pct = quote ? quote.pctChange : 0
      const preClose = quote ? quote.preClose : 0
      const dirColor = colorForDiff(change, fallbackText)

      const status = quote ? quote.marketStatus : '加载中'
      const statusColor = status === '交易中' ? DOWN_COLOR : (status === '午间休市' || status === '集合竞价' || status === '盘前' ? '#f59e0b' : 'var(--st-muted)')
      // 状态指示灯使用品牌蓝/绿（A股交易中常亮绿色或蓝色均可，这里用品牌色更清晰，涨跌保持红绿）
      const statusDotColor = status === '交易中' ? 'var(--st-brand)' : statusColor

      const metric = (label, value, color) =>
        h('div', { className: 'st-metric', key: label },
          h('div', { className: 'st-metric-label' }, label),
          h('div', { className: 'st-metric-value', style: { color: color || fallbackText } }, value))

      return h('section', { className: 'st-card st-quote-card' },
        h('div', { className: 'st-quote-top' },
          // 左：名称 / 代码 / 大价格 / 状态
          h('div', { className: 'st-quote-left' },
            h('div', { className: 'st-quote-name-row' },
              h('h2', { className: 'st-quote-name' }, name),
              h('span', { className: 'st-added-pill' }, h(ClockCheckIcon), h('span', null, '已添加'))
            ),
            h('div', { className: 'st-quote-sub' },
              h('span', { className: 'st-quote-code' }, code),
              h('span', { className: 'st-quote-type' }, typeLabel)
            ),
            h('div', { className: 'st-price-row' },
              h('div', { className: 'st-big-price', style: { color: dirColor } },
                quote ? fmtPrice(quote.price, digits) : '--'),
              h('div', { className: 'st-delta-col' },
                h('div', { className: 'st-delta-change', style: { color: dirColor } },
                  quote ? (change > 0 ? '+' : '') + fmtPrice(change, digits) : '--'),
                h('div', { className: 'st-delta-badge', style: { color: dirColor, background: trendBg(pct) } },
                  pct > 0 ? '↗' : pct < 0 ? '↘' : '', ' ', quote ? (pct > 0 ? '+' : '') + pct.toFixed(2) + '%' : '--')
              )
            ),
            h('div', { className: 'st-quote-status-row' },
              h('span', { className: 'st-status-dot', style: { background: statusDotColor } }),
              h('span', { className: 'st-status-text', style: { color: status === '交易中' ? statusDotColor : 'var(--st-muted)' } }, status),
              quote && quote.quoteTimeShort ? h('span', { className: 'st-status-time' }, quote.quoteTimeShort + ' 北京时间') : null
            ),
            h('div', { className: 'st-cost-bar' },
              hasCostValue(item)
                ? h('button', {
                    type: 'button',
                    className: 'st-cost-pill',
                    onClick: () => onEditCost(item),
                    title: hasAmountValue(item.amount)
                      ? `投入本金 ${fmtAmountFull(item.amount)} 元；「金额」为按现价折算的当前市值，随行情实时变动，点击修改`
                      : '点击修改成本价、投入金额或清除成本',
                  },
                    h('span', { className: 'st-cost-pill-dot' }),
                    h('span', null, '成本 ' + fmtPrice(item.cost, digits)),
                    hasAmountValue(item.amount) && quote && quote.price
                      ? (() => {
                          const st = calcCostAmountStats(item.cost, item.amount, quote.price)
                          return [
                            h('span', { key: 'amt', className: 'st-cost-pill-amt' }, '金额 ' + fmtAmountFull(st.marketValue)),
                            h('b', { key: 'pnl', className: 'st-cost-pill-pnl', style: { color: colorForDiff(st.pnlMoney) } },
                              `${fmtSignedMoney(st.pnlMoney)}元 (${st.pnlPct >= 0 ? '+' : ''}${st.pnlPct.toFixed(2)}%)`),
                          ]
                        })()
                      : null,
                    hasAmountValue(item.amount) && !(quote && quote.price)
                      ? h('span', { className: 'st-cost-pill-amt' }, '本金 ' + fmtAmountFull(item.amount))
                      : null,
                    !hasAmountValue(item.amount) && quote && quote.price
                      ? h('b', { className: 'st-cost-pill-pnl', style: { color: colorForDiff(quote.price - item.cost) } },
                          (quote.price - item.cost >= 0 ? '浮盈 +' : '浮亏 ') + (((quote.price - item.cost) / item.cost) * 100).toFixed(2) + '%')
                      : null
                  )
                : null,
              h('button', {
                type: 'button',
                className: 'st-btn st-btn-sm st-cost-set-btn',
                onClick: () => onEditCost(item),
              }, hasCostValue(item) ? '修改成本' : '+ 设置成本线')
            )
          ),
          // 右：3x3 指标网格
          h('div', { className: 'st-metrics-grid' },
            metric('最高', quote ? fmtPrice(quote.high, digits) : '--', quote && preClose ? colorForDiff(quote.high - preClose, fallbackText) : fallbackText),
            metric('昨收', quote ? fmtPrice(quote.preClose, digits) : '--'),
            metric('换手率', quote && quote.turnoverRate !== null && quote.turnoverRate !== undefined ? quote.turnoverRate.toFixed(2) + '%' : '--'),
            metric('最低', quote ? fmtPrice(quote.low, digits) : '--', quote && preClose ? colorForDiff(quote.low - preClose, fallbackText) : fallbackText),
            metric('总市值', quote ? fmtYi(quote.totalCapYi) : '--'),
            metric('成交量', quote ? fmtVolumeHand(quote.volumeHand) : '--'),
            metric('今开', quote ? fmtPrice(quote.open, digits) : '--', quote && preClose ? colorForDiff(quote.open - preClose, fallbackText) : fallbackText),
            metric('振幅', quote && quote.amplitude !== null && quote.amplitude !== undefined ? quote.amplitude.toFixed(2) + '%' : '--'),
            metric('成交额', quote ? fmtAmountYuan(quote.amountYuan) : '--')
          )
        ),
        // 底部数据条：数据源 + 自动刷新 + 手动刷新
        h('div', { className: 'st-quote-footer' },
          h('span', { className: 'st-source-note' },
            '数据源：' + (quote && quote.source === 'eastmoney' ? '东方财富' : '腾讯行情') + ' 实时快照 · 日/周/月 K 线来自东方财富'),
          h('div', { className: 'st-footer-actions' },
            h('label', { className: 'st-auto-label' },
              h('input', { type: 'checkbox', checked: autoRefresh, onChange: e => onToggleAuto(e.target.checked) }),
              h('span', null, autoRefresh ? '自动刷新 (3秒)' : '自动刷新已关')
            ),
            h('button', { type: 'button', className: 'st-btn st-btn-sm', onClick: onRefresh, disabled: refreshing },
              refreshing ? '刷新中...' : '立即刷新')
          )
        )
      )
    }

    /* ---------- 主图（K线 / 分时） ---------- */
    function drawBadge(ctx, text, bx, by, bw, bh, bg) {
      ctx.save()
      ctx.fillStyle = bg
      if (typeof ctx.roundRect === 'function') { ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 4); ctx.fill() }
      else ctx.fillRect(bx, by, bw, bh)
      ctx.fillStyle = '#ffffff'
      ctx.font = '11px sans-serif'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, bx + 6, by + bh / 2)
      ctx.restore()
    }

    function drawCostLines(ctx, costLines, plotL, plotW, plotT, plotH, yFor, quote, digits, rightW) {
      if (!costLines || !costLines.length) return
      const curPrice = quote && quote.price ? quote.price : null
      const gutterW = rightW || AXIS_W
      const bx = plotL + plotW + 3
      const bw = Math.max(64, gutterW - 7)
      const bh = 28
      const items = []

      // 第一遍只画细虚线（进绘图区但绝不写字/画标签遮挡 K 线），并收集轴标签
      for (const cl of costLines) {
        if (!(cl.cost > 0)) continue
        const rawY = yFor(cl.cost)
        const inRange = rawY >= plotT + 8 && rawY <= plotT + plotH - 8
        if (inRange) {
          ctx.save()
          ctx.strokeStyle = cl.color
          ctx.lineWidth = 1.2
          ctx.setLineDash([7, 4])
          ctx.beginPath()
          ctx.moveTo(plotL, rawY)
          ctx.lineTo(plotL + plotW, rawY)
          ctx.stroke()
          ctx.restore()
        }
        items.push({ cl, rawY, inRange, above: rawY < plotT })
      }

      // 所有标签统一排在右侧价格轴列（绘图区外），做垂直防重叠
      const minPos = plotT + 1
      const maxPos = plotT + plotH - bh - 1
      const boxes = items.map((it, idx) => {
        const want = it.inRange ? it.rawY - bh / 2 : (it.above ? minPos : maxPos)
        const pos = Math.max(minPos, Math.min(maxPos, want))
        return { ...it, pos, idx }
      }).sort((a, b) => a.pos - b.pos)
      for (let i = 1; i < boxes.length; i++) {
        if (boxes[i].pos < boxes[i - 1].pos + bh + 3) boxes[i].pos = boxes[i - 1].pos + bh + 3
      }
      if (boxes.length && boxes[boxes.length - 1].pos > maxPos) {
        boxes[boxes.length - 1].pos = maxPos
        for (let i = boxes.length - 2; i >= 0; i--) {
          if (boxes[i].pos > boxes[i + 1].pos - bh - 3) boxes[i].pos = boxes[i + 1].pos - bh - 3
        }
      }

      for (const b of boxes) {
        const cl = b.cl
        const lp = (typeof cl.price === 'number' && cl.price > 0) ? cl.price : null
        const pnl = lp ? ((lp - cl.cost) / cl.cost) * 100 : null
        const costText = cl.cost.toFixed(digits) + (!b.inRange ? (b.above ? ' ↑' : ' ↓') : '')
        // 第二行：名称 + 盈亏百分比，按卡片宽度自动截断省略
        const suffix = pnl !== null ? ` ${pnl >= 0 ? '+' : ''}${pnl.toFixed(1)}%` : ''
        const origName = cl.name || ''
        let name = origName.slice(0, 9)
        ctx.save()
        ctx.font = '10px sans-serif'
        while (name.length > 1 && ctx.measureText(name + suffix).width > bw - 12) name = name.slice(0, -1)
        if (name.length < origName.length) name = name.slice(0, -1) + '…'

        // 卡片与真实成本价位之间的小连接竖条（画在绘图区外的轴边缘上）
        ctx.strokeStyle = cl.color
        ctx.lineWidth = 2
        const fromY = Math.max(plotT, Math.min(plotT + plotH, b.rawY))
        ctx.beginPath()
        ctx.moveTo(plotL + plotW + 1, fromY)
        ctx.lineTo(plotL + plotW + 1, b.pos + bh / 2)
        ctx.stroke()

        ctx.fillStyle = cl.color
        ctx.beginPath()
        if (typeof ctx.roundRect === 'function') ctx.roundRect(bx, b.pos, bw, bh, 4)
        else ctx.rect(bx, b.pos, bw, bh)
        ctx.fill()

        ctx.fillStyle = '#ffffff'
        ctx.textAlign = 'left'
        ctx.textBaseline = 'middle'
        ctx.font = 'bold 11px sans-serif'
        ctx.textAlign = 'left'
        ctx.fillText(costText, bx + 6, b.pos + 9)
        // 填了投入金额才在第一行右侧显示「当前金额（按该成本线所属股票的现价折算）」，不填不显示
        if (hasAmountValue(cl.amount)) {
          const st = calcCostAmountStats(cl.cost, cl.amount, lp)
          const amtText = fmtAmountShort(st ? st.marketValue : cl.amount)
          ctx.save()
          ctx.font = '10px sans-serif'
          ctx.textAlign = 'right'
          const fits = ctx.measureText(costText).width + ctx.measureText(amtText).width + 12 <= bw - 12
          if (fits) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
            ctx.fillText(amtText, bx + bw - 6, b.pos + 9)
          }
          ctx.restore()
        }
        ctx.font = '10px sans-serif'
        ctx.fillText(name + suffix, bx + 6, b.pos + 20.5)
        ctx.restore()
      }
    }

    const CHART_PAD_L = 10
    const AXIS_W = 72
    const COST_AXIS_W = 152 // 有成本线时右侧轴列加宽，专门放成本标签不遮挡K线
    const AXIS_H = 26

    function readThemeColors(el) {
      const cs = window.getComputedStyle(el)
      const get = (k, fb) => (cs.getPropertyValue(k) || '').trim() || fb
      return {
        text: get('--dsw-alias-label-primary', '#1f2329'),
        muted: get('--dsw-alias-label-secondary', '#8a8f99'),
        border: get('--dsw-alias-border-l1', 'rgba(128,128,128,0.18)'),
        grid: get('--dsw-alias-border-l1', 'rgba(128,128,128,0.14)'),
        brand: get('--dsw-alias-brand-primary', '#4176e6'),
        crosshair: get('--dsw-alias-label-secondary', '#8a8f99'),
      }
    }

    function useCanvasSize(ref) {
      const [size, setSize] = useState({ w: 900, h: 360 })
      useEffect(() => {
        const el = ref.current
        if (!el) return undefined
        const ro = new ResizeObserver(entries => {
          for (const entry of entries) {
            const w = Math.max(200, entry.contentRect.width)
            const hgt = Math.max(140, entry.contentRect.height)
            setSize(prev => (Math.abs(prev.w - w) > 0.5 || Math.abs(prev.h - hgt) > 0.5 ? { w: w, h: hgt } : prev))
          }
        })
        ro.observe(el)
        return () => ro.disconnect()
      }, [ref])
      return size
    }

    function minuteIndexOf(timeStr) {
      const parts = String(timeStr || '09:30').split(':')
      const m = Number(parts[0]) * 60 + Number(parts[1] || 0)
      if (m <= 690) return Math.max(0, m - 570) // 09:30 -> 0, 11:30 -> 120
      return Math.min(241, 121 + (m - 780)) // 13:00 -> 121, 15:00 -> 241
    }

    function KlineCanvas({ period, bars, trends, quote, maActive, bollActive, view, hover, onHover, indicators, onWheel, onDragPan, costLines = [] }) {
      const wrapRef = useRef(null)
      const canvasRef = useRef(null)
      const size = useCanvasSize(wrapRef)
      const dragRef = useRef(null)

      useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const dpr = window.devicePixelRatio || 1
        const { w, h: height } = size
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(height * dpr)
        const ctx = canvas.getContext('2d')
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.clearRect(0, 0, w, height)

        const theme = readThemeColors(canvas)
        const plotL = CHART_PAD_L
        const rightW = (costLines && costLines.length) ? COST_AXIS_W : AXIS_W
        const plotW = Math.max(50, w - CHART_PAD_L - rightW)
        const plotT = 10
        const plotB = height - AXIS_H
        const plotH = Math.max(50, plotB - plotT)

        const drawText = (text, x, y, color, align = 'left', font = '11px sans-serif') => {
          ctx.font = font
          ctx.fillStyle = color
          ctx.textAlign = align
          ctx.textBaseline = 'middle'
          ctx.fillText(text, x, y)
        }

        if (period === 'minute') {
          const pts = trends || []
          const pre = (quote && quote.preClose) || (pts.length ? pts[0].price : 1)
          if (!pts.length || !pre) {
            drawText('暂无分时数据', w / 2, height / 2, theme.muted, 'center', '13px sans-serif')
            return
          }
          let maxDev = pre * 0.002
          for (const p of pts) {
            maxDev = Math.max(maxDev, Math.abs(p.price - pre), Math.abs((p.avgPrice || p.price) - pre))
          }
          maxDev *= 1.15
          const minP = pre - maxDev
          const maxP = pre + maxDev
          const volMax = Math.max(1, ...pts.map(p => p.volume || 0))

          const volH = plotH * 0.18
          const priceH = plotH - volH - 8
          const xFor = (p) => plotL + (minuteIndexOf(p.time) / 241) * plotW
          const yFor = (val) => plotT + ((maxP - val) / (maxP - minP || 1)) * priceH

          // 网格与百分比刻度
          ctx.strokeStyle = theme.grid
          ctx.lineWidth = 1
          for (let i = 0; i <= 4; i++) {
            const val = minP + ((maxP - minP) * i) / 4
            const y = plotT + (priceH * (4 - i)) / 4
            ctx.beginPath(); ctx.moveTo(plotL, y); ctx.lineTo(plotL + plotW, y); ctx.stroke()
            const pctVal = ((val - pre) / pre) * 100
            drawText((pctVal > 0 ? '+' : '') + pctVal.toFixed(2) + '%', plotL + plotW + 8, y, colorForDiff(val - pre, theme.muted))
          }
          // 昨收基准线
          ctx.save()
          ctx.setLineDash([4, 4])
          ctx.strokeStyle = theme.muted
          const yPre = yFor(pre)
          ctx.beginPath(); ctx.moveTo(plotL, yPre); ctx.lineTo(plotL + plotW, yPre); ctx.stroke()
          ctx.restore()

          // 分时成交量柱
          const barW = Math.max(1, plotW / 245)
          pts.forEach((p, i) => {
            const vh = ((p.volume || 0) / volMax) * (volH - 4)
            ctx.fillStyle = i > 0 && p.price < pts[i - 1].price ? DOWN_COLOR : UP_COLOR
            ctx.globalAlpha = 0.75
            ctx.fillRect(xFor(p) - barW / 2, plotT + priceH + 8 + (volH - vh), barW, vh)
            ctx.globalAlpha = 1
          })

          // 均价线
          ctx.beginPath()
          ctx.strokeStyle = '#f59e0b'
          ctx.lineWidth = 1.3
          pts.forEach((p, i) => {
            const x = xFor(p), y = yFor(p.avgPrice || p.price)
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
          })
          ctx.stroke()

          // 价格线 + 渐变面积
          const grad = ctx.createLinearGradient(0, plotT, 0, plotT + priceH)
          grad.addColorStop(0, 'rgba(59, 130, 246, 0.22)')
          grad.addColorStop(1, 'rgba(59, 130, 246, 0.01)')
          ctx.beginPath()
          pts.forEach((p, i) => {
            const x = xFor(p), y = yFor(p.price)
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
          })
          ctx.strokeStyle = '#3b82f6'
          ctx.lineWidth = 1.6
          ctx.stroke()

          ctx.lineTo(xFor(pts[pts.length - 1]), plotT + priceH)
          ctx.lineTo(xFor(pts[0]), plotT + priceH)
          ctx.closePath()
          ctx.fillStyle = grad
          ctx.fill()

          // 最新实时价格参考线
          if (quote && quote.price) {
            const liveY = yFor(Math.min(maxP, Math.max(minP, quote.price)))
            ctx.save()
            ctx.setLineDash([3, 3])
            ctx.strokeStyle = colorForDiff(quote.price - pre, theme.text)
            ctx.beginPath(); ctx.moveTo(plotL, liveY); ctx.lineTo(plotL + plotW, liveY); ctx.stroke()
            ctx.restore()
          }

          // 成本线叠加（分时）
          drawCostLines(ctx, costLines, plotL, plotW, plotT, plotH, yFor, quote, priceDigits(quote), rightW)

          // 时间刻度
          const timeTicks = [
            { label: '09:30', pos: 0 },
            { label: '10:30', pos: 60 },
            { label: '11:30/13:00', pos: 120 },
            { label: '14:00', pos: 180 },
            { label: '15:00', pos: 241 },
          ]
          for (const tk of timeTicks) {
            const x = plotL + (tk.pos / 241) * plotW
            drawText(tk.label, x, plotB + 13, theme.muted, 'center')
          }

          // 十字光标
          if (hover && hover.index !== null && pts[hover.index]) {
            const p = pts[hover.index]
            const x = xFor(p)
            ctx.save()
            ctx.setLineDash([4, 4])
            ctx.strokeStyle = theme.crosshair
            ctx.beginPath(); ctx.moveTo(x, plotT); ctx.lineTo(x, plotB); ctx.stroke()
            const y = yFor(p.price)
            ctx.beginPath(); ctx.moveTo(plotL, y); ctx.lineTo(plotL + plotW, y); ctx.stroke()
            ctx.restore()
            drawText((p.time || '') + '  ' + p.price.toFixed(3), Math.min(Math.max(x + 8, plotL), plotL + plotW - 150), plotT + 10, theme.text, 'left', '12px sans-serif')
          }
          return
        }

        // 日 / 周 / 月 K线
        const all = bars || []
        if (!all.length) {
          drawText('暂无 K 线数据', w / 2, height / 2, theme.muted, 'center', '13px sans-serif')
          return
        }
        const { start, end } = view
        const visible = all.slice(start, end)
        if (!visible.length) return

        let minP = Infinity, maxP = -Infinity
        visible.forEach((b, vi) => {
          const gi = start + vi
          minP = Math.min(minP, b.low)
          maxP = Math.max(maxP, b.high)
          if (maActive.includes('MA5') && indicators.ma5[gi] !== null) { minP = Math.min(minP, indicators.ma5[gi]); maxP = Math.max(maxP, indicators.ma5[gi]) }
          if (maActive.includes('MA10') && indicators.ma10[gi] !== null) { minP = Math.min(minP, indicators.ma10[gi]); maxP = Math.max(maxP, indicators.ma10[gi]) }
          if (maActive.includes('MA20') && indicators.ma20[gi] !== null) { minP = Math.min(minP, indicators.ma20[gi]); maxP = Math.max(maxP, indicators.ma20[gi]) }
          if (maActive.includes('MA60') && indicators.ma60[gi] !== null) { minP = Math.min(minP, indicators.ma60[gi]); maxP = Math.max(maxP, indicators.ma60[gi]) }
          if (bollActive) {
            if (indicators.boll.upper[gi] !== null) maxP = Math.max(maxP, indicators.boll.upper[gi])
            if (indicators.boll.lower[gi] !== null) minP = Math.min(minP, indicators.boll.lower[gi])
          }
        })
        const pad = (maxP - minP || maxP * 0.01 || 1) * 0.07
        minP -= pad; maxP += pad

        const digits = priceDigits(quote)
        const xFor = (localIdx) => plotL + ((localIdx + 0.5) / visible.length) * plotW
        const yFor = (val) => plotT + ((maxP - val) / (maxP - minP || 1)) * plotH

        // 水平网格 + 价格轴
        for (let i = 0; i <= 4; i++) {
          const val = minP + ((maxP - minP) * i) / 4
          const y = plotT + (plotH * (4 - i)) / 4
          ctx.strokeStyle = theme.grid
          ctx.lineWidth = 1
          ctx.beginPath(); ctx.moveTo(plotL, y); ctx.lineTo(plotL + plotW, y); ctx.stroke()
          drawText(val.toFixed(digits), plotL + plotW + 8, y, theme.muted)
        }

        // BOLL 轨道带与三线
        if (bollActive) {
          ctx.beginPath()
          let started = false
          for (let gi = start; gi < end; gi++) {
            const u = indicators.boll.upper[gi]
            if (u === null) continue
            const x = xFor(gi - start)
            if (!started) { ctx.moveTo(x, yFor(u)); started = true } else ctx.lineTo(x, yFor(u))
          }
          for (let gi = end - 1; gi >= start; gi--) {
            const l = indicators.boll.lower[gi]
            if (l === null) continue
            ctx.lineTo(xFor(gi - start), yFor(l))
          }
          ctx.closePath()
          ctx.fillStyle = 'rgba(14, 165, 233, 0.06)'
          ctx.fill()

          const drawLineSeries = (arr, color, dash) => {
            ctx.save()
            if (dash) ctx.setLineDash(dash)
            ctx.beginPath()
            ctx.strokeStyle = color
            ctx.lineWidth = 1.2
            let pen = false
            for (let gi = start; gi < end; gi++) {
              const v = arr[gi]
              if (v === null || v === undefined) continue
              const x = xFor(gi - start), y = yFor(v)
              if (!pen) { ctx.moveTo(x, y); pen = true } else ctx.lineTo(x, y)
            }
            ctx.stroke()
            ctx.restore()
          }
          drawLineSeries(indicators.boll.upper, BOLL_DEF.upper, [5, 3])
          drawLineSeries(indicators.boll.mid, BOLL_DEF.mid)
          drawLineSeries(indicators.boll.lower, BOLL_DEF.lower, [5, 3])
        }

        // K 线蜡烛（红涨绿跌）
        const step = plotW / visible.length
        const bodyW = Math.max(1.5, Math.min(18, Math.floor(step * 0.66)))
        visible.forEach((b, vi) => {
          const x = xFor(vi)
          const up = b.close >= b.open
          const col = up ? UP_COLOR : DOWN_COLOR
          ctx.strokeStyle = col
          ctx.lineWidth = 1
          ctx.beginPath(); ctx.moveTo(x, yFor(b.high)); ctx.lineTo(x, yFor(b.low)); ctx.stroke()
          const yOpen = yFor(b.open), yClose = yFor(b.close)
          const top = Math.min(yOpen, yClose)
          const bh = Math.max(1, Math.abs(yClose - yOpen))
          ctx.fillStyle = col
          ctx.fillRect(x - bodyW / 2, top, bodyW, bh)
        })

        // MA 线
        const maSeries = { MA5: indicators.ma5, MA10: indicators.ma10, MA20: indicators.ma20, MA60: indicators.ma60 }
        for (const def of MA_DEFS) {
          if (!maActive.includes(def.key)) continue
          const arr = maSeries[def.key]
          ctx.beginPath()
          ctx.strokeStyle = def.color
          ctx.lineWidth = 1.3
          let pen = false
          for (let gi = start; gi < end; gi++) {
            const v = arr[gi]
            if (v === null || v === undefined) continue
            const x = xFor(gi - start), y = yFor(v)
            if (!pen) { ctx.moveTo(x, y); pen = true } else ctx.lineTo(x, y)
          }
          ctx.stroke()
        }

        // 成本线叠加（日/周/月）
        drawCostLines(ctx, costLines, plotL, plotW, plotT, plotH, yFor, quote, digits, rightW)

        // X 轴日期刻度（5 个）
        for (let i = 0; i <= 4; i++) {
          const vi = Math.min(visible.length - 1, Math.round(((visible.length - 1) * i) / 4))
          const x = xFor(vi)
          drawText(visible[vi].date, Math.min(Math.max(x, plotL + 28), plotL + plotW - 36), plotB + 13, theme.muted, 'center')
        }

        // 十字光标
        if (hover && hover.index !== null) {
          const vi = hover.index
          const x = xFor(vi)
          ctx.save()
          ctx.setLineDash([4, 4])
          ctx.strokeStyle = theme.crosshair
          ctx.lineWidth = 1
          ctx.beginPath(); ctx.moveTo(x, plotT); ctx.lineTo(x, plotB); ctx.stroke()
          if (hover.y !== null && hover.y !== undefined && hover.y >= plotT && hover.y <= plotB) {
            const val = maxP - ((hover.y - plotT) / plotH) * (maxP - minP)
            ctx.beginPath(); ctx.moveTo(plotL, hover.y); ctx.lineTo(plotL + plotW, hover.y); ctx.stroke()
            ctx.restore()
            ctx.fillStyle = theme.brand
            ctx.fillRect(plotL + plotW + 2, hover.y - 10, AXIS_W - 4, 20)
            drawText(val.toFixed(digits), plotL + plotW + 8, hover.y, '#ffffff')
          } else {
            ctx.restore()
          }
        }
      }, [period, bars, trends, quote, maActive, bollActive, view, hover, indicators, size, costLines])

      const handleMouseMove = (e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        const mx = e.clientX - rect.left
        const my = e.clientY - rect.top
        const rightW = (costLines && costLines.length) ? COST_AXIS_W : AXIS_W
        const plotW = Math.max(50, size.w - CHART_PAD_L - rightW)
        if (period === 'minute') {
          const count = trends ? trends.length : 0
          if (!count) return
          let bestI = 0, bestD = Infinity
          for (let i = 0; i < count; i++) {
            const x = CHART_PAD_L + (minuteIndexOf(trends[i].time) / 241) * plotW
            const d = Math.abs(x - mx)
            if (d < bestD) { bestD = d; bestI = i }
          }
          onHover({ index: bestI, y: my })
        } else {
          const n = view.end - view.start
          if (n <= 0) return
          let localIdx = Math.floor(((mx - CHART_PAD_L) / plotW) * n)
          localIdx = Math.max(0, Math.min(n - 1, localIdx))
          onHover({ index: localIdx, y: my })
        }
        if (dragRef.current) {
          const dx = e.clientX - dragRef.current.x
          const stepPx = plotW / Math.max(1, view.end - view.start)
          const barsDelta = Math.round(-dx / Math.max(1, stepPx))
          if (barsDelta !== 0) {
            dragRef.current.x = e.clientX
            onDragPan(barsDelta)
          }
        }
      }

      const wheelCbRef = useRef(onWheel)
      wheelCbRef.current = onWheel
      useEffect(() => {
        const el = wrapRef.current
        if (!el) return undefined
        const fn = ev => { ev.preventDefault(); wheelCbRef.current(ev.deltaY) }
        el.addEventListener('wheel', fn, { passive: false })
        return () => el.removeEventListener('wheel', fn)
      }, [])

      return h('div', {
        ref: wrapRef,
        className: 'st-canvas-wrap st-main-chart-wrap',
        onMouseMove: handleMouseMove,
        onMouseLeave: () => { dragRef.current = null; onHover(null) },
        onMouseDown: e => { dragRef.current = { x: e.clientX } },
        onMouseUp: () => { dragRef.current = null },
        style: { cursor: 'crosshair' },
      }, h('canvas', { ref: canvasRef, style: { width: '100%', height: '100%', display: 'block' } }))
    }

    /* ---------- 副图指标（MACD / 成交量 / KDJ / RSI） ---------- */
    function SubIndicatorCanvas({ kind, period, bars, trends, quote, view, hover, onHover, subData, wideAxis = false }) {
      const wrapRef = useRef(null)
      const canvasRef = useRef(null)
      const size = useCanvasSize(wrapRef)
      const volMa5 = useMemo(() => (bars ? calcMA(bars.map(b => b.volume || 0), 5) : []), [bars])
      const volMa10 = useMemo(() => (bars ? calcMA(bars.map(b => b.volume || 0), 10) : []), [bars])

      useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const dpr = window.devicePixelRatio || 1
        const { w, h: height } = size
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(height * dpr)
        const ctx = canvas.getContext('2d')
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.clearRect(0, 0, w, height)

        const theme = readThemeColors(canvas)
        const plotL = CHART_PAD_L
        const plotW = Math.max(50, w - CHART_PAD_L - (wideAxis ? COST_AXIS_W : AXIS_W))
        const plotT = 8
        const plotB = height - 8
        const plotH = Math.max(40, plotB - plotT)

        const drawLine = (arr, start, end, color) => {
          ctx.beginPath()
          ctx.strokeStyle = color
          ctx.lineWidth = 1.3
          let pen = false
          for (let gi = start; gi < end; gi++) {
            const v = arr[gi]
            if (v === null || v === undefined || Number.isNaN(v)) continue
            const x = plotL + ((gi - start + 0.5) / Math.max(1, end - start)) * plotW
            const y = plotT + ((ctx._maxV - v) / (ctx._maxV - ctx._minV || 1)) * plotH
            if (!pen) { ctx.moveTo(x, y); pen = true } else ctx.lineTo(x, y)
          }
          ctx.stroke()
        }

        if (period === 'minute') {
          const pts = trends || []
          if (!pts.length) return
          const count = pts.length
          const xFor = (i) => plotL + ((i + 0.5) / count) * plotW
          if (kind === 'vol') {
            const maxV = Math.max(1, ...pts.map(p => p.volume || 0))
            ctx.strokeStyle = theme.grid
            ctx.strokeRect(plotL, plotT, plotW, plotH)
            const bw = Math.max(1, (plotW / count) * 0.65)
            pts.forEach((p, i) => {
              const bh = ((p.volume || 0) / maxV) * (plotH - 6)
              ctx.fillStyle = (i > 0 && p.price < pts[i - 1].price) ? DOWN_COLOR : UP_COLOR
              ctx.globalAlpha = 0.8
              ctx.fillRect(xFor(i) - bw / 2, plotB - bh, bw, bh)
              ctx.globalAlpha = 1
            })
            ctx.font = '11px sans-serif'; ctx.fillStyle = theme.muted; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
            ctx.fillText((maxV / 10000).toFixed(2) + '万手', plotL + plotW + 8, plotT + 10)
          } else {
            const data = subData
            if (!data) return
            ctx._minV = 0; ctx._maxV = 1
            const series = kind === 'macd' ? [data.dif, data.dea] : kind === 'kdj' ? [data.k, data.d, data.j] : [data.rsi6, data.rsi12, data.rsi24]
            let lo = Infinity, hi = -Infinity
            for (const arr of series) for (const v of arr) if (v !== null && v !== undefined) { lo = Math.min(lo, v); hi = Math.max(hi, v) }
            if (kind === 'macd') {
              lo = Math.min(lo, 0); hi = Math.max(hi, 0)
              const pad = (hi - lo || 0.01) * 0.15
              lo -= pad; hi += pad
            } else { lo = 0; hi = 100 }
            ctx._minV = lo; ctx._maxV = hi
            ctx.strokeStyle = theme.grid
            ctx.beginPath(); ctx.moveTo(plotL, plotT); ctx.lineTo(plotL + plotW, plotT); ctx.stroke()
            ctx.beginPath(); ctx.moveTo(plotL, plotB); ctx.lineTo(plotL + plotW, plotB); ctx.stroke()
            const yFor = (v) => plotT + ((hi - v) / (hi - lo || 1)) * plotH
            ctx.save()
            const seriesDraw = (arr, color) => {
              ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = 1.2
              arr.forEach((v, i) => { if (v === null) return; if (i === 0) ctx.moveTo(xFor(i), yFor(v)); else ctx.lineTo(xFor(i), yFor(v)) })
              ctx.stroke()
            }
            if (kind === 'macd') {
              const bw = Math.max(1, (plotW / count) * 0.5)
              data.macd.forEach((m, i) => {
                const y0 = yFor(0), y1 = yFor(m)
                ctx.fillStyle = m >= 0 ? UP_COLOR : DOWN_COLOR
                ctx.fillRect(xFor(i) - bw / 2, Math.min(y0, y1), bw, Math.max(1, Math.abs(y1 - y0)))
              })
              seriesDraw(data.dif, '#f59e0b')
              seriesDraw(data.dea, '#38bdf8')
            } else if (kind === 'kdj') {
              seriesDraw(data.k, '#f59e0b'); seriesDraw(data.d, '#38bdf8'); seriesDraw(data.j, '#a855f7')
            } else {
              seriesDraw(data.rsi6, '#f59e0b'); seriesDraw(data.rsi12, '#38bdf8'); seriesDraw(data.rsi24, '#a855f7')
            }
            ctx.restore()
          }
          return
        }

        const all = bars || []
        const { start, end } = view
        const n = Math.max(1, end - start)
        if (!all.length) return
        const xFor = (gi) => plotL + ((gi - start + 0.5) / n) * plotW

        // 网格上下边框
        ctx.strokeStyle = theme.grid
        ctx.beginPath(); ctx.moveTo(plotL, plotT); ctx.lineTo(plotL + plotW, plotT); ctx.stroke()
        ctx.beginPath(); ctx.moveTo(plotL, plotB); ctx.lineTo(plotL + plotW, plotB); ctx.stroke()

        if (kind === 'vol') {
          let maxV = 1
          for (let gi = start; gi < end; gi++) maxV = Math.max(maxV, all[gi].volume || 0)
          const bw = Math.max(1.5, Math.min(16, (plotW / n) * 0.66))
          for (let gi = start; gi < end; gi++) {
            const b = all[gi]
            const bh = ((b.volume || 0) / maxV) * (plotH - 8)
            ctx.fillStyle = b.close >= b.open ? UP_COLOR : DOWN_COLOR
            ctx.globalAlpha = 0.85
            ctx.fillRect(xFor(gi) - bw / 2, plotB - bh, bw, bh)
            ctx.globalAlpha = 1
          }
          ctx._minV = 0; ctx._maxV = maxV
          drawLine(volMa5, start, end, '#f59e0b')
          drawLine(volMa10, start, end, '#3b82f6')
          ctx.font = '11px sans-serif'; ctx.fillStyle = theme.muted; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
          ctx.fillText((maxV / 10000).toFixed(1) + '万手', plotL + plotW + 8, plotT + 10)
        } else if (kind === 'macd') {
          const { dif, dea, macd } = subData
          let lo = 0, hi = 0
          for (let gi = start; gi < end; gi++) {
            lo = Math.min(lo, dif[gi] || 0, dea[gi] || 0, macd[gi] || 0)
            hi = Math.max(hi, dif[gi] || 0, dea[gi] || 0, macd[gi] || 0)
          }
          const pad = (hi - lo || 0.01) * 0.15
          lo -= pad; hi += pad
          ctx._minV = lo; ctx._maxV = hi
          const yFor = (v) => plotT + ((hi - v) / (hi - lo || 1)) * plotH
          // 零轴
          ctx.strokeStyle = theme.grid
          ctx.beginPath(); ctx.moveTo(plotL, yFor(0)); ctx.lineTo(plotL + plotW, yFor(0)); ctx.stroke()

          const bw = Math.max(1, Math.min(14, (plotW / n) * 0.5))
          for (let gi = start; gi < end; gi++) {
            const m = macd[gi] || 0
            const y0 = yFor(0), y1 = yFor(m)
            ctx.fillStyle = m >= 0 ? UP_COLOR : DOWN_COLOR
            ctx.fillRect(xFor(gi) - bw / 2, Math.min(y0, y1), bw, Math.max(1, Math.abs(y1 - y0)))
          }
          drawLine(dif, start, end, '#f59e0b')
          drawLine(dea, start, end, '#38bdf8')
          ctx.font = '11px sans-serif'; ctx.fillStyle = theme.muted; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
          ctx.fillText(hi.toFixed(priceDigits(quote)), plotL + plotW + 8, plotT + 8)
          ctx.fillText(lo.toFixed(priceDigits(quote)), plotL + plotW + 8, plotB - 8)
        } else if (kind === 'kdj') {
          const { k, d, j } = subData
          let lo = Infinity, hi = -Infinity
          for (let gi = start; gi < end; gi++) {
            lo = Math.min(lo, k[gi] ?? Infinity, d[gi] ?? Infinity, j[gi] ?? Infinity)
            hi = Math.max(hi, k[gi] ?? -Infinity, d[gi] ?? -Infinity, j[gi] ?? -Infinity)
          }
          if (!Number.isFinite(lo)) { lo = 0; hi = 100 }
          lo = Math.min(lo, 0); hi = Math.max(hi, 100)
          ctx._minV = lo; ctx._maxV = hi
          drawLine(k, start, end, '#f59e0b')
          drawLine(d, start, end, '#38bdf8')
          drawLine(j, start, end, '#a855f7')
          ctx.font = '11px sans-serif'; ctx.fillStyle = theme.muted; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
          ctx.fillText('100', plotL + plotW + 8, plotT + 10)
          ctx.fillText('0', plotL + plotW + 8, plotB - 10)
        } else if (kind === 'rsi') {
          const { rsi6, rsi12, rsi24 } = subData
          ctx._minV = 0; ctx._maxV = 100
          drawLine(rsi6, start, end, '#f59e0b')
          drawLine(rsi12, start, end, '#38bdf8')
          drawLine(rsi24, start, end, '#a855f7')
          ctx.font = '11px sans-serif'; ctx.fillStyle = theme.muted; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
          ctx.fillText('100', plotL + plotW + 8, plotT + 10)
          ctx.fillText('50', plotL + plotW + 8, (plotT + plotB) / 2)
          ctx.fillText('0', plotL + plotW + 8, plotB - 10)
        }

        // 十字光标（与主图对齐）
        if (hover && hover.index !== null && hover.index >= 0 && hover.index < n) {
          const x = xFor(start + hover.index)
          ctx.save()
          ctx.setLineDash([4, 4])
          ctx.strokeStyle = theme.crosshair
          ctx.beginPath(); ctx.moveTo(x, plotT); ctx.lineTo(x, plotB); ctx.stroke()
          ctx.restore()
        }
      }, [kind, period, bars, trends, quote, view, hover, subData, size, volMa5, volMa10, wideAxis])

      return h('div', { ref: wrapRef, className: 'st-canvas-wrap st-sub-chart-wrap' },
        h('canvas', { ref: canvasRef, style: { width: '100%', height: '100%', display: 'block' } }))
    }

    /* ---------- 时间线进度条（拖动查看历史区间，支持两端缩放窗口） ---------- */
    function TimelineNavigator({ bars, viewRange, onChange }) {
      const trackRef = useRef(null)
      const sessionRef = useRef(null)
      const total = bars.length

      useEffect(() => {
        const onMove = ev => {
          const s = sessionRef.current
          if (!s || !s.trackW) return
          const dx = ev.clientX - s.startClientX
          const deltaBars = Math.round((dx / s.trackW) * s.total)
          if (s.mode === 'pan') {
            const maxStart = Math.max(0, s.total - s.count)
            const newStart = Math.max(0, Math.min(maxStart, s.viewStart + deltaBars))
            onChange({ count: s.count, offset: s.total - s.count - newStart })
          } else if (s.mode === 'left') {
            const end = s.end
            const minStart = Math.max(0, end - s.total)
            const newStart = Math.max(minStart, Math.min(end - Math.min(25, end), s.viewStart + deltaBars))
            onChange({ count: Math.max(1, end - newStart), offset: s.total - end })
          } else if (s.mode === 'right') {
            const start = s.viewStart
            const maxEnd = s.total
            const minEnd = Math.min(start + Math.min(25, s.total - start), s.total)
            const newEnd = Math.max(minEnd, Math.min(maxEnd, s.end + deltaBars))
            onChange({ count: Math.max(1, newEnd - start), offset: s.total - newEnd })
          }
        }
        const onUp = () => {
          if (sessionRef.current) {
            sessionRef.current = null
            document.body.style.userSelect = ''
          }
        }
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
        window.addEventListener('pointercancel', onUp)
        return () => {
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onUp)
          window.removeEventListener('pointercancel', onUp)
          document.body.style.userSelect = ''
        }
      }, [onChange])

      const startSession = (mode, ev) => {
        ev.stopPropagation()
        ev.preventDefault()
        if (!trackRef.current || !total) return
        const trackW = trackRef.current.getBoundingClientRect().width || 1
        sessionRef.current = {
          mode,
          startClientX: ev.clientX,
          trackW,
          total,
          viewStart: viewRange.start,
          end: viewRange.end,
          count: viewRange.count,
        }
        document.body.style.userSelect = 'none'
      }

      const handleTrackPointerDown = ev => {
        ev.preventDefault()
        if (!trackRef.current || !total) return
        const rect = trackRef.current.getBoundingClientRect()
        const trackW = rect.width || 1
        const count = Math.max(1, viewRange.count)
        const maxStart = Math.max(0, total - count)
        const ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / trackW))
        const newStart = Math.max(0, Math.min(maxStart, Math.round(ratio * total - count / 2)))
        onChange({ count, offset: total - count - newStart })
        sessionRef.current = {
          mode: 'pan',
          startClientX: ev.clientX,
          trackW,
          total,
          viewStart: newStart,
          end: newStart + count,
          count,
        }
        document.body.style.userSelect = 'none'
      }

      if (!total || viewRange.count <= 0) return null

      const leftPct = (viewRange.start / total) * 100
      const widthPct = Math.max(4, (viewRange.count / total) * 100)
      const rightPct = Math.min(100, leftPct + widthPct)
      const firstDate = bars[0] ? bars[0].date : ''
      const lastDate = bars[total - 1] ? bars[total - 1].date : ''
      const curStartDate = bars[viewRange.start] ? bars[viewRange.start].date : ''
      const curEndDate = bars[Math.max(viewRange.start, viewRange.end - 1)]
        ? bars[Math.max(viewRange.start, viewRange.end - 1)].date : ''

      // 迷你收盘价走势（缩略概览）
      const minC = Math.min(...bars.map(b => b.close))
      const maxC = Math.max(...bars.map(b => b.close))
      const span = maxC - minC || 1
      const step = Math.max(1, Math.floor(total / 260))
      const pts = []
      for (let i = 0; i < total; i += step) {
        const x = (i / Math.max(1, total - 1)) * 1000
        const y = 32 - ((bars[i].close - minC) / span) * 28
        pts.push(x.toFixed(1) + ',' + y.toFixed(1))
      }

      return h('div', { className: 'st-timeline' },
        h('div', {
          ref: trackRef,
          className: 'st-tl-track',
          onPointerDown: handleTrackPointerDown,
          title: '左右拖动滑块查看历史时间线；点轨道跳转；拖动滑块两端调整显示范围',
        },
          h('svg', {
            className: 'st-tl-spark', viewBox: '0 0 1000 36', preserveAspectRatio: 'none', 'aria-hidden': 'true',
          }, h('polyline', { fill: 'none', points: pts.join(' ') })),
          h('div', { className: 'st-tl-mask', style: { left: 0, width: leftPct + '%' } }),
          h('div', { className: 'st-tl-mask', style: { left: rightPct + '%', width: Math.max(0, 100 - rightPct) + '%' } }),
          h('div', {
            className: 'st-tl-thumb',
            style: { left: leftPct + '%', width: widthPct + '%' },
            role: 'slider',
            tabIndex: 0,
            'aria-label': 'K线时间线位置',
            'aria-valuemin': 1,
            'aria-valuemax': total,
            'aria-valuenow': Math.round(viewRange.start) + 1,
            onPointerDown: e => startSession('pan', e),
            onKeyDown: e => {
              const maxOffset = Math.max(0, total - viewRange.count)
              const maxStart = maxOffset
              const stepBars = Math.max(2, Math.round(viewRange.count * 0.1))
              if (e.key === 'ArrowLeft') {
                e.preventDefault()
                const ns = Math.max(0, viewRange.start - stepBars)
                onChange({ count: viewRange.count, offset: maxOffset - ns })
              } else if (e.key === 'ArrowRight') {
                e.preventDefault()
                const ns = Math.min(maxStart, viewRange.start + stepBars)
                onChange({ count: viewRange.count, offset: maxOffset - ns })
              } else if (e.key === 'Home') {
                e.preventDefault()
                onChange({ count: viewRange.count, offset: maxOffset })
              } else if (e.key === 'End') {
                e.preventDefault()
                onChange({ count: viewRange.count, offset: 0 })
              }
            },
          },
            h('div', { className: 'st-tl-handle st-tl-handle-l', onPointerDown: e => startSession('left', e) }),
            h('div', { className: 'st-tl-grip' }, h('i'), h('i'), h('i')),
            h('div', { className: 'st-tl-handle st-tl-handle-r', onPointerDown: e => startSession('right', e) })
          )
        ),
        h('div', { className: 'st-tl-dates' },
          h('span', null, firstDate),
          h('span', { className: 'st-tl-cur' }, `${curStartDate} ~ ${curEndDate}（显示 ${viewRange.count} / 共 ${total} 根）`),
          h('span', null, lastDate)
        )
      )
    }

    /* ---------- 图表区域（工具栏 + 图例 + 主图 + 副图） ---------- */
    function ChartSection({ quote, settings, onUpdateSettings, costLines = [], costCandidates = [], selectedSecid }) {
      const initSecid = quote && quote.secid
      const initPeriod = settings.period
      const initEntry = readChartEntry(initSecid, initPeriod, settings.fq)
      const initHasData = hasUsableChartData(initEntry, initPeriod)
      const [bars, setBars] = useState(initHasData ? initEntry.bars : [])
      const [trends, setTrends] = useState(initHasData ? initEntry.trends : [])
      const [status, setStatus] = useState(initHasData ? 'ready' : 'idle')
      const [error, setError] = useState('')
      const [view, setView] = useState({ count: 110, offset: 0 }) // offset: 距末尾偏移根数
      const [hover, setHover] = useState(null)
      const [costMenuOpen, setCostMenuOpen] = useState(false)
      const costGroupRef = useRef(null)
      const reqSeq = useRef(0)

      useEffect(() => {
        if (!costMenuOpen) return undefined
        const onDown = e => {
          if (costGroupRef.current && !costGroupRef.current.contains(e.target)) setCostMenuOpen(false)
        }
        document.addEventListener('pointerdown', onDown)
        return () => document.removeEventListener('pointerdown', onDown)
      }, [costMenuOpen])

      const activeCostSecids = costLines.map(c => c.secid)
      const toggleCostCandidate = (secid) => {
        // 从当前实际显示的几条出发切换勾选状态，方便快速增减多条成本线
        const cur = settings.costLinesMode === 'custom'
          ? settings.costLineSelected.slice()
          : activeCostSecids.slice()
        const idx = cur.indexOf(secid)
        if (idx >= 0) cur.splice(idx, 1); else cur.push(secid)
        onUpdateSettings({ costLinesMode: 'custom', costLineSelected: cur, costLinesOn: true })
      }

      const secid = quote && quote.secid
      const period = settings.period

      const loadChart = useCallback(async (silent, forceNetwork = false) => {
        if (!secid) return
        const seq = ++reqSeq.current
        if (!silent) setStatus('loading')
        setError('')
        try {
          const entry = await loadChartCached(secid, period, settings.fq, { force: forceNetwork })
          if (seq !== reqSeq.current) return
          if (period === 'minute') {
            setTrends(entry.trends || [])
          } else {
            setBars(entry.bars || [])
          }
          setStatus('ready')
        } catch (err) {
          if (seq !== reqSeq.current) return
          // 静默刷新失败且界面已有旧图时，继续展示旧图不清屏
          if (!silent) { setError(err.message || String(err)); setStatus('error') }
        }
      }, [secid, period, settings.fq])

      // 切换股票/周期/复权：命中缓存立即无遮罩展示（新鲜缓存不发请求，过期缓存后台静默校准）；仅完全无缓存时才显示加载态
      useEffect(() => {
        setHover(null)
        setView({ count: 110, offset: 0 })
        const entry = readChartEntry(secid, period, settings.fq)
        if (hasUsableChartData(entry, period)) {
          setBars(entry.bars || [])
          setTrends(entry.trends || [])
          setError('')
          setStatus('ready')
          loadChart(true, false)
        } else {
          setBars([])
          setTrends([])
          loadChart(false, false)
        }
      }, [loadChart])

      // 自动刷新时同步刷新图形数据（K线 15 秒，分时 8 秒，后台静默替换不打断显示）
      useEffect(() => {
        if (!settings.autoRefresh || !secid) return undefined
        const ms = period === 'minute' ? 8000 : 15000
        const timer = setInterval(() => {
          if (document.hidden) return
          loadChart(true, true)
        }, ms)
        return () => clearInterval(timer)
      }, [settings.autoRefresh, secid, period, loadChart])

      const maActive = settings.ma
      const bollActive = settings.boll && period !== 'minute'

      const indicators = useMemo(() => {
        const closes = bars.map(b => b.close)
        return {
          ma5: calcMA(closes, 5),
          ma10: calcMA(closes, 10),
          ma20: calcMA(closes, 20),
          ma60: calcMA(closes, 60),
          boll: calcBOLL(bars, 20, 2),
          macd: calcMACD(bars),
          kdj: calcKDJ(bars, 9),
          rsi6: calcRSI(closes, 6),
          rsi12: calcRSI(closes, 12),
          rsi24: calcRSI(closes, 24),
        }
      }, [bars])

      const minuteMacd = useMemo(() => {
        if (period !== 'minute') return null
        return calcMACD(trends.map(p => ({ close: p.price })))
      }, [trends, period])

      const total = period === 'minute' ? trends.length : bars.length
      const viewRange = useMemo(() => {
        const count = Math.min(view.count, Math.max(1, total))
        const maxOffset = Math.max(0, total - count)
        const offset = Math.max(0, Math.min(maxOffset, view.offset))
        const end = total - offset
        const start = Math.max(0, end - count)
        return { start, end, count: end - start }
      }, [total, view])

      // 图例数据：悬停处或最新一根
      const legendIdx = useMemo(() => {
        if (period === 'minute') {
          if (hover && hover.index !== null && trends[hover.index]) return hover.index
          return trends.length - 1
        }
        if (hover && hover.index !== null && bars[viewRange.start + hover.index]) return viewRange.start + hover.index
        return bars.length - 1
      }, [period, hover, trends, bars, viewRange])

      const renderLegend = () => {
        if (period === 'minute') {
          const p = trends[legendIdx]
          if (!p) return null
          const pre = (quote && quote.preClose) || p.price
          const pct = pre ? ((p.price - pre) / pre) * 100 : 0
          return h('div', { className: 'st-legend-row' },
            h('span', { className: 'st-legend-item' }, p.time),
            h('span', { className: 'st-legend-item', style: { color: colorForDiff(p.price - pre) } }, '价格 ' + p.price.toFixed(priceDigits(quote))),
            h('span', { className: 'st-legend-item', style: { color: '#f59e0b' } }, '均价 ' + (p.avgPrice || p.price).toFixed(priceDigits(quote))),
            h('span', { className: 'st-legend-item' }, '量 ' + fmtVolumeHand(p.volume)),
            h('span', { className: 'st-legend-item', style: { color: colorForDiff(pct) } }, (pct >= 0 ? '+' : '') + pct.toFixed(2) + '%')
          )
        }
        const b = bars[legendIdx]
        if (!b) return null
        const gi = legendIdx
        const chg = gi > 0 ? b.close - bars[gi - 1].close : 0
        const chgPct = gi > 0 && bars[gi - 1].close ? (chg / bars[gi - 1].close) * 100 : 0
        const digits = priceDigits(quote)
        return h('div', { className: 'st-legend-row' },
          h('span', { className: 'st-legend-item st-legend-date' }, b.date),
          h('span', { className: 'st-legend-item' }, '开 ', h('b', { style: { color: colorForDiff(b.open - (bars[gi - 1] ? bars[gi - 1].close : b.open) ) } }, b.open.toFixed(digits))),
          h('span', { className: 'st-legend-item' }, '高 ', h('b', { style: { color: UP_COLOR } }, b.high.toFixed(digits))),
          h('span', { className: 'st-legend-item' }, '低 ', h('b', { style: { color: DOWN_COLOR } }, b.low.toFixed(digits))),
          h('span', { className: 'st-legend-item' }, '收 ', h('b', { style: { color: colorForDiff(chg) } }, b.close.toFixed(digits))),
          h('span', { className: 'st-legend-item', style: { color: colorForDiff(chg) } }, (chg >= 0 ? '+' : '') + chgPct.toFixed(2) + '%'),
          maActive.includes('MA5') && indicators.ma5[gi] !== null ? h('span', { className: 'st-legend-item', style: { color: MA_DEFS[0].color } }, 'MA5:' + indicators.ma5[gi].toFixed(digits)) : null,
          maActive.includes('MA10') && indicators.ma10[gi] !== null ? h('span', { className: 'st-legend-item', style: { color: MA_DEFS[1].color } }, 'MA10:' + indicators.ma10[gi].toFixed(digits)) : null,
          maActive.includes('MA20') && indicators.ma20[gi] !== null ? h('span', { className: 'st-legend-item', style: { color: MA_DEFS[2].color } }, 'MA20:' + indicators.ma20[gi].toFixed(digits)) : null,
          maActive.includes('MA60') && indicators.ma60[gi] !== null ? h('span', { className: 'st-legend-item', style: { color: MA_DEFS[3].color } }, 'MA60:' + indicators.ma60[gi].toFixed(digits)) : null,
          bollActive && indicators.boll.mid[gi] !== null ? h('span', { className: 'st-legend-item', style: { color: BOLL_DEF.mid } }, 'BOLL:', indicators.boll.mid[gi].toFixed(digits),
            ' / ', h('span', { style: { color: BOLL_DEF.upper } }, indicators.boll.upper[gi].toFixed(digits)),
            ' / ', h('span', { style: { color: BOLL_DEF.lower } }, indicators.boll.lower[gi].toFixed(digits))) : null
        )
      }

      const effectiveSub = period === 'minute' ? (settings.subIndicator === 'macd' ? 'macd' : 'vol') : settings.subIndicator
      const handleTimelineChange = useCallback(next => {
        setView(v => ({ ...v, count: next.count, offset: next.offset }))
      }, [])

      const renderSubLegend = () => {
        const gi = period === 'minute' ? Math.min(trends.length - 1, hover && hover.index !== null ? hover.index : trends.length - 1) : legendIdx
        if (gi < 0) return null
        const k = effectiveSub
        if (k === 'vol') {
          const v = period === 'minute' ? (trends[gi] ? trends[gi].volume : 0) : (bars[gi] ? bars[gi].volume : 0)
          return h('div', { className: 'st-legend-row st-sub-legend' },
            h('span', { className: 'st-legend-item' }, '成交量 VOL：', fmtVolumeHand(v)),
            period !== 'minute' ? h('span', { className: 'st-legend-item st-legend-hint' }, '红柱放量上涨 · 绿柱下跌') : null)
        }
        if (k === 'macd') {
          const src = period === 'minute' ? minuteMacd : indicators.macd
          if (!src || gi < 0 || src.dif[gi] === null) return null
          return h('div', { className: 'st-legend-row st-sub-legend' },
            h('span', { className: 'st-legend-item', style: { color: '#f59e0b' } }, 'DIF ' + src.dif[gi].toFixed(3)),
            h('span', { className: 'st-legend-item', style: { color: '#38bdf8' } }, 'DEA ' + src.dea[gi].toFixed(3)),
            h('span', { className: 'st-legend-item', style: { color: src.macd[gi] >= 0 ? UP_COLOR : DOWN_COLOR } }, 'MACD ' + src.macd[gi].toFixed(3)))
        }
        if (k === 'kdj' && period !== 'minute') {
          const { k: K, d: D, j: J } = indicators.kdj
          if (K[gi] === null || K[gi] === undefined) return null
          return h('div', { className: 'st-legend-row st-sub-legend' },
            h('span', { className: 'st-legend-item', style: { color: '#f59e0b' } }, 'K ' + K[gi].toFixed(2)),
            h('span', { className: 'st-legend-item', style: { color: '#38bdf8' } }, 'D ' + D[gi].toFixed(2)),
            h('span', { className: 'st-legend-item', style: { color: '#a855f7' } }, 'J ' + J[gi].toFixed(2)))
        }
        if (k === 'rsi' && period !== 'minute') {
          const { rsi6, rsi12, rsi24 } = indicators
          if (rsi6[gi] === null || rsi6[gi] === undefined) return null
          return h('div', { className: 'st-legend-row st-sub-legend' },
            h('span', { className: 'st-legend-item', style: { color: '#f59e0b' } }, 'RSI6 ' + rsi6[gi].toFixed(2)),
            h('span', { className: 'st-legend-item', style: { color: '#38bdf8' } }, 'RSI12 ' + rsi12[gi].toFixed(2)),
            h('span', { className: 'st-legend-item', style: { color: '#a855f7' } }, 'RSI24 ' + rsi24[gi].toFixed(2)))
        }
        return null
      }

      const toggleMa = (key) => {
        const cur = settings.ma.slice()
        const idx = cur.indexOf(key)
        if (idx >= 0) cur.splice(idx, 1); else cur.push(key)
        onUpdateSettings({ ma: cur })
      }

      return h('section', { className: 'st-card st-chart-card' },
        // 周期选项栏
        h('div', { className: 'st-period-bar' },
          h('div', { className: 'st-seg-group', role: 'tablist' },
            PERIOD_OPTIONS.map(opt =>
              h('button', {
                key: opt.key,
                type: 'button',
                className: 'st-seg-btn' + (period === opt.key ? ' is-active' : ''),
                onClick: () => onUpdateSettings({ period: opt.key }),
              }, opt.label))
          ),
          // MA / BOLL 选项：只有日、周、月K线显示
          period !== 'minute'
            ? h('div', { className: 'st-overlay-group' },
                h('span', { className: 'st-overlay-label' }, '叠加'),
                MA_DEFS.map(def =>
                  h('button', {
                    key: def.key,
                    type: 'button',
                    className: 'st-chip' + (maActive.includes(def.key) ? ' is-active' : ''),
                    onClick: () => toggleMa(def.key),
                    title: '切换 ' + def.label + ' 均线叠加',
                  }, h('i', { className: 'st-dot', style: { background: def.color } }), def.label)
                ),
                h('span', { className: 'st-chip-sep' }),
                h('button', {
                  type: 'button',
                  className: 'st-chip' + (bollActive ? ' is-active' : ''),
                  onClick: () => onUpdateSettings({ boll: !settings.boll }),
                  title: '切换布林带 BOLL(20,2) 叠加',
                }, h('i', { className: 'st-dot', style: { background: BOLL_DEF.mid } }), 'BOLL')
              )
            : h('div', { className: 'st-overlay-group st-muted-text' }, '分时图仅展示价格线与均价线'),
          // 成本线开关与多条显示选项（分时与K线均可用）
          h('div', { className: 'st-cost-group', ref: costGroupRef },
            h('button', {
              type: 'button',
              className: 'st-chip st-cost-chip' + (settings.costLinesOn && costLines.length ? ' is-active' : ''),
              onClick: () => onUpdateSettings({ costLinesOn: !settings.costLinesOn }),
              title: '开启/关闭在图上叠加显示成本线',
            }, h('i', { className: 'st-dot', style: { background: '#3b82f6' } }), '成本线' + (costLines.length ? `(${costLines.length})` : '')),
            h('button', {
              type: 'button',
              className: 'st-btn st-btn-sm st-cost-more-btn' + (costMenuOpen ? ' is-open' : ''),
              onClick: () => setCostMenuOpen(o => !o),
              title: '选择显示单条或多条成本线',
            }, '多条 ▾'),
            costMenuOpen
              ? h('div', { className: 'st-cost-popover', onPointerDown: e => e.stopPropagation() },
                  h('div', { className: 'st-cost-pop-title' }, '成本线显示选项'),
                  [
                    { key: 'current', label: '仅当前标的的成本线' },
                    { key: 'all', label: `全部成本线（共 ${costCandidates.length} 条）` },
                    { key: 'custom', label: '自定义勾选多条成本线' },
                  ].map(opt =>
                    h('label', { key: opt.key, className: 'st-cost-radio-row' },
                      h('input', {
                        type: 'radio',
                        name: 'st-cost-mode',
                        checked: settings.costLinesMode === opt.key,
                        onChange: () => onUpdateSettings({ costLinesMode: opt.key, costLinesOn: true }),
                      }),
                      h('span', null, opt.label)
                    )
                  ),
                  h('div', { className: 'st-cost-pop-divider' }),
                  costCandidates.length
                    ? h('div', { className: 'st-cost-check-list' },
                        costCandidates.map(c =>
                          h('label', { key: c.secid, className: 'st-cost-check-row' },
                            h('input', {
                              type: 'checkbox',
                              checked: activeCostSecids.includes(c.secid),
                              onChange: () => toggleCostCandidate(c.secid),
                            }),
                            h('span', { className: 'st-cost-check-name' }, c.name),
                            h('span', { className: 'st-cost-check-val' }, Number(c.cost).toFixed(priceDigits(c)))
                          )
                        )
                      )
                    : h('div', { className: 'st-cost-pop-empty' }, '还没有标的填成本价。可在左侧列表悬停点「¥」或右上方「设置成本线」填写。')
                )
              : null
          ),
          // 右侧：复权选择与缩放复位（仅非分时）
          period !== 'minute'
            ? h('div', { className: 'st-chart-right-tools' },
                h('select', {
                  className: 'st-select-sm',
                  value: settings.fq,
                  onChange: e => onUpdateSettings({ fq: Number(e.target.value) }),
                  title: '复权方式',
                },
                  h('option', { value: 1 }, '前复权'),
                  h('option', { value: 0 }, '不复权')
                ),
                h('button', {
                  type: 'button', className: 'st-btn st-btn-sm', title: '重置缩放位置',
                  onClick: () => setView({ count: 110, offset: 0 }),
                }, '复位')
              )
            : null
        ),
        renderLegend(),
        // 主图区域
        h('div', { className: 'st-chart-body' },
          status === 'loading' ? h('div', { className: 'st-chart-overlay' }, h('div', { className: 'st-spinner' }), h('span', null, '正在加载图表...')) : null,
          status === 'error' ? h('div', { className: 'st-chart-overlay' },
            h('div', { className: 'st-error-text' }, error || '图表加载失败'),
            h('button', { type: 'button', className: 'st-btn st-btn-sm', onClick: () => loadChart(false) }, '重试')
          ) : null,
          h(KlineCanvas, {
            period,
            bars,
            trends,
            quote,
            maActive,
            bollActive,
            view: viewRange,
            hover,
            onHover: setHover,
            indicators,
            costLines,
            onWheel: (deltaY) => {
              if (period === 'minute') return
              const factor = deltaY > 0 ? 1.15 : 0.87
              setView(v => ({ ...v, count: Math.max(25, Math.min(Math.max(50, bars.length), Math.round(v.count * factor))) }))
            },
            onDragPan: (deltaBars) => {
              if (period === 'minute') return
              setView(v => ({ ...v, offset: Math.max(0, v.offset + deltaBars) }))
            },
          })
        ),
        // 副图工具栏 + 图例 + 副图
        h('div', { className: 'st-sub-header' },
          h('div', { className: 'st-seg-group st-sub-seg' },
            SUB_OPTIONS.filter(opt => period !== 'minute' || opt.key === 'macd' || opt.key === 'vol').map(opt =>
              h('button', {
                key: opt.key,
                type: 'button',
                className: 'st-seg-btn st-sub-btn' + (effectiveSub === opt.key ? ' is-active' : ''),
                onClick: () => onUpdateSettings({ subIndicator: opt.key }),
              }, opt.label))
          ),
          renderSubLegend(),
          period !== 'minute' ? h('span', { className: 'st-legend-hint st-chart-tip' }, '滚轮缩放 · 拖拽平移 · 底部滑块拖动时间') : null
        ),
        h(SubIndicatorCanvas, {
          kind: effectiveSub,
          period,
          bars,
          trends,
          quote,
          wideAxis: costLines.length > 0,
          view: viewRange,
          hover,
          onHover: setHover,
          subData: effectiveSub === 'macd' && period === 'minute'
            ? minuteMacd
            : {
                dif: indicators.macd.dif, dea: indicators.macd.dea, macd: indicators.macd.macd,
                k: indicators.kdj.k, d: indicators.kdj.d, j: indicators.kdj.j,
                rsi6: indicators.rsi6, rsi12: indicators.rsi12, rsi24: indicators.rsi24,
              },
        }),
        period !== 'minute' && status === 'ready'
          ? h(TimelineNavigator, { bars, viewRange, onChange: handleTimelineChange })
          : null
      )
    }

    /* ---------- 添加弹窗（搜索 + 图片识别批量添加） ---------- */
    function AddModal({ existingSecids, onClose, onAddBatch }) {
      const [tab, setTab] = useState('search')
      const [query, setQuery] = useState('')
      const [results, setResults] = useState([])
      const [searching, setSearching] = useState(false)
      const [searchErr, setSearchErr] = useState('')

      // 图片识别状态
      const [ocrBusy, setOcrBusy] = useState(false)
      const [ocrProgress, setOcrProgress] = useState('')
      const [ocrCandidates, setOcrCandidates] = useState([]) // [{secid, code, name, typeLabel, matchedBy}]
      const [checked, setChecked] = useState({}) // secid -> boolean
      const [ocrRawLogs, setOcrRawLogs] = useState([]) // [{label, text}]
      const [ocrError, setOcrError] = useState('')
      const [addedFlash, setAddedFlash] = useState('')

      const fileInputRef = useRef(null)
      const searchSeq = useRef(0)
      const inputRef = useRef(null)

      useEffect(() => {
        if (inputRef.current) inputRef.current.focus()
      }, [])

      // 搜索防抖
      useEffect(() => {
        if (tab !== 'search') return undefined
        const q = query.trim()
        if (!q) { setResults([]); setSearchErr(''); return undefined }
        const timer = setTimeout(async () => {
          const seq = ++searchSeq.current
          setSearching(true)
          setSearchErr('')
          try {
            const data = await apiGet('/search?q=' + encodeURIComponent(q))
            if (seq !== searchSeq.current) return
            setResults(data.items || [])
          } catch (err) {
            if (seq !== searchSeq.current) return
            setSearchErr(err.message || String(err))
          } finally {
            if (seq === searchSeq.current) setSearching(false)
          }
        }, 250)
        return () => clearTimeout(timer)
      }, [query, tab])

      const handleAddOne = (item) => {
        onAddBatch([item])
        setAddedFlash(`已添加「${item.name}」`)
      }

      // 将任意图片文件规范化为 PNG（最大边 2400px，兼顾精度与 OCR 速度）
      const fileToPngBlob = (file) => new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file)
        const img = new Image()
        img.onload = () => {
          URL.revokeObjectURL(url)
          let { width, height } = img
          const maxDim = 2400
          if (Math.max(width, height) > maxDim) {
            const scale = maxDim / Math.max(width, height)
            width = Math.round(width * scale)
            height = Math.round(height * scale)
          }
          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height
          const ctx = canvas.getContext('2d')
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, width, height)
          ctx.drawImage(img, 0, 0, width, height)
          canvas.toBlob(blob => {
            if (blob) resolve(blob); else reject(new Error('图片转换失败'))
          }, 'image/png')
        }
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('无法读取该图片文件')) }
        img.src = url
      })

      const processFiles = useCallback(async (filesLike) => {
        const files = Array.from(filesLike || []).filter(f => f && (f.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/i.test(f.name)))
        if (!files.length) return
        setOcrBusy(true)
        setOcrError('')
        const foundMap = new Map(ocrCandidates.map(c => [c.secid, c]))
        const newChecked = { ...checked }
        const newLogs = ocrRawLogs.slice()
        try {
          for (let i = 0; i < files.length; i++) {
            setOcrProgress(`正在识别第 ${i + 1}/${files.length} 张图片...`)
            const blob = await fileToPngBlob(files[i])
            const res = await fetch(API + '/ocr', {
              method: 'POST',
              headers: { 'content-type': 'image/png' },
              body: blob,
            })
            const data = await res.json().catch(() => null)
            if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || `HTTP ${res.status}`)
            newLogs.push({ label: files[i].name || `剪贴板截图 ${i + 1}`, text: data.rawText || '' })
            for (const cand of (data.candidates || [])) {
              if (!foundMap.has(cand.secid)) {
                foundMap.set(cand.secid, cand)
                newChecked[cand.secid] = true
              }
            }
          }
          setOcrCandidates([...foundMap.values()])
          setChecked(newChecked)
          setOcrRawLogs(newLogs)
        } catch (err) {
          setOcrError(err.message || String(err))
          setOcrCandidates([...foundMap.values()])
          setChecked(newChecked)
          setOcrRawLogs(newLogs)
        } finally {
          setOcrBusy(false)
          setOcrProgress('')
        }
      }, [ocrCandidates, checked, ocrRawLogs])

      // Ctrl+V 粘贴图片
      useEffect(() => {
        if (tab !== 'image') return undefined
        const onPaste = (e) => {
          const items = e.clipboardData && e.clipboardData.items
          if (!items) return
          const files = []
          for (const it of items) {
            if (it.kind === 'file' && it.type.startsWith('image/')) {
              const f = it.getAsFile()
              if (f) files.push(f)
            }
          }
          if (files.length) {
            e.preventDefault()
            processFiles(files)
          }
        }
        window.addEventListener('paste', onPaste)
        return () => window.removeEventListener('paste', onPaste)
      }, [tab, processFiles])

      const selectedCount = Object.values(checked).filter(Boolean).length
      const existingSet = useMemo(() => new Set(existingSecids), [existingSecids])

      const submitOcrAdd = () => {
        const chosen = ocrCandidates.filter(c => checked[c.secid])
        if (!chosen.length) return
        onAddBatch(chosen)
        setAddedFlash(`已批量添加 ${chosen.length} 个标的`)
        onClose()
      }

      return h('div', {
        className: 'st-modal-backdrop',
        onMouseDown: e => { if (e.target === e.currentTarget) onClose() },
      },
        h('div', { className: 'st-modal', role: 'dialog', 'aria-modal': 'true' },
          h('div', { className: 'st-modal-header' },
            h('h3', { className: 'st-modal-title' }, '添加自选标的'),
            h('button', { type: 'button', className: 'st-icon-btn', onClick: onClose, title: '关闭' }, '×')
          ),
          h('div', { className: 'st-modal-tabs' },
            h('button', {
              type: 'button',
              className: 'st-modal-tab' + (tab === 'search' ? ' is-active' : ''),
              onClick: () => setTab('search'),
            }, '搜索添加'),
            h('button', {
              type: 'button',
              className: 'st-modal-tab' + (tab === 'image' ? ' is-active' : ''),
              onClick: () => setTab('image'),
            }, '图片识别批量添加')
          ),

          tab === 'search'
            ? h('div', { className: 'st-modal-body' },
                h('div', { className: 'st-search-box' },
                  h('input', {
                    ref: inputRef,
                    className: 'st-input',
                    value: query,
                    placeholder: '输入股票名称 / 代码 / 拼音首字母，如：贵州茅台、600519、GZMT',
                    onChange: e => setQuery(e.target.value),
                  })
                ),
                h('div', { className: 'st-search-status' },
                  searching ? '正在搜索...' : '',
                  searchErr ? h('span', { style: { color: UP_COLOR } }, searchErr) : null,
                  addedFlash ? h('span', { style: { color: DOWN_COLOR, marginLeft: 8 } }, addedFlash) : null
                ),
                h('div', { className: 'st-search-results' },
                  !query.trim() ? h('div', { className: 'st-empty-tip' }, '支持 A 股个股（沪深北）、ETF/LOF 基金与指数。输入代码或名称即可搜索。') : null,
                  query.trim() && !searching && !results.length && !searchErr
                    ? h('div', { className: 'st-empty-tip' }, '没有找到匹配的标的，换个关键词试试') : null,
                  results.map(item => {
                    const added = existingSet.has(item.secid)
                    return h('div', { key: item.secid, className: 'st-search-row' },
                      h('div', { className: 'st-search-info' },
                        h('div', { className: 'st-search-name-line' },
                          h('span', { className: 'st-search-name' }, item.name),
                          h('span', { className: 'st-tag' }, item.typeLabel)
                        ),
                        h('div', { className: 'st-search-code' }, item.code)
                      ),
                      h('div', { className: 'st-search-right' },
                        item.price !== undefined
                          ? h('div', { className: 'st-search-price-col' },
                              h('div', { style: { color: colorForDiff(item.pctChange || 0) } }, fmtPrice(item.price, priceDigits(item))),
                              h('div', { className: 'st-search-pct', style: { color: colorForDiff(item.pctChange || 0) } },
                                item.pctChange !== undefined ? (item.pctChange > 0 ? '+' : '') + Number(item.pctChange).toFixed(2) + '%' : ''))
                          : null,
                        h('button', {
                          type: 'button',
                          className: 'st-btn st-btn-sm' + (added ? '' : ' st-btn-primary'),
                          disabled: added,
                          onClick: () => handleAddOne(item),
                        }, added ? '已添加' : '+ 添加')
                      )
                    )
                  })
                )
              )
            : h('div', { className: 'st-modal-body' },
                h('div', {
                  className: 'st-dropzone' + (ocrBusy ? ' is-busy' : ''),
                  onClick: () => { if (!ocrBusy && fileInputRef.current) fileInputRef.current.click() },
                  onDragOver: e => { e.preventDefault(); e.stopPropagation() },
                  onDrop: e => { e.preventDefault(); e.stopPropagation(); if (!ocrBusy) processFiles(e.dataTransfer.files) },
                },
                  h('div', { className: 'st-drop-title' }, ocrBusy ? (ocrProgress || '正在识别...') : '点击选择 / 拖拽图片到此处 / Ctrl+V 粘贴截图'),
                  h('div', { className: 'st-drop-sub' },
                    '使用 Windows 本地离线 OCR 只提取图片中的 6 位证券代码（不识别名称、不做模糊匹配），可多选多张图片，代码经行情接口精确校验后批量添加'),
                  h('input', {
                    ref: fileInputRef,
                    type: 'file',
                    accept: 'image/*',
                    multiple: true,
                    style: { display: 'none' },
                    onChange: e => { processFiles(e.target.files); e.target.value = '' },
                  })
                ),
                ocrError ? h('div', { className: 'st-ocr-error' }, ocrError) : null,
                ocrCandidates.length > 0
                  ? h('div', { className: 'st-ocr-result-box' },
                      h('div', { className: 'st-ocr-result-bar' },
                        h('label', { className: 'st-check-label' },
                          h('input', {
                            type: 'checkbox',
                            checked: selectedCount === ocrCandidates.length && ocrCandidates.length > 0,
                            onChange: e => {
                              const v = e.target.checked
                              const next = {}
                              ocrCandidates.forEach(c => { next[c.secid] = v })
                              setChecked(next)
                            },
                          }),
                          h('span', null, `识别到 ${ocrCandidates.length} 个有效标的（已选 ${selectedCount} 个）`)
                        )
                      ),
                      h('div', { className: 'st-ocr-list' },
                        ocrCandidates.map(c => {
                          const added = existingSet.has(c.secid)
                          return h('label', { key: c.secid, className: 'st-ocr-item' },
                            h('input', {
                              type: 'checkbox',
                              checked: Boolean(checked[c.secid]),
                              onChange: e => setChecked(prev => ({ ...prev, [c.secid]: e.target.checked })),
                            }),
                            h('span', { className: 'st-ocr-item-name' }, c.name),
                            h('span', { className: 'st-ocr-item-code' }, c.code),
                            h('span', { className: 'st-tag' }, c.typeLabel),
                            added ? h('span', { className: 'st-ocr-dup' }, '已在列表') : null
                          )
                        })
                      )
                    )
                  : (!ocrBusy
                      ? h('div', { className: 'st-ocr-hint' },
                          ocrRawLogs.length > 0
                            ? '未从图片中识别到可验证的 6 位代码。图片导入只识别 6 位数字代码（不按名称搜索），请确保截图里有清晰的代码。'
                            : '提示：图片导入只识别里面的 6 位证券代码（不识别名称，避免模糊匹配出错），结果会先展示给你勾选确认。')
                      : null),
                ocrRawLogs.length > 0
                  ? h('details', { className: 'st-raw-details' },
                      h('summary', null, '查看 OCR 原始识别文本'),
                      h('pre', { className: 'st-raw-pre' }, ocrRawLogs.map(l => `【${l.label}】\n${l.text || '(未识别到文字)'}`).join('\n\n'))
                    )
                  : null
              ),

          h('div', { className: 'st-modal-footer' },
            tab === 'image' && ocrCandidates.length > 0
              ? h('button', {
                  type: 'button',
                  className: 'st-btn st-btn-primary',
                  disabled: selectedCount === 0 || ocrBusy,
                  onClick: submitOcrAdd,
                }, `添加所选 (${selectedCount})`)
              : null,
            h('button', { type: 'button', className: 'st-btn', onClick: onClose }, '关闭')
          )
        )
      )
    }

    /* ---------- 主页面 ---------- */
    function StockTrendPage() {
      const [settings, setSettings] = useState(loadPrefs)
      const [watchlist, setWatchlist] = useState(loadWatchlist)
      const [selectedSecid, setSelectedSecid] = useState(() => {
        try { return localStorage.getItem(LS_SELECTED) || '' } catch { return '' }
      })
      const [quotesMap, setQuotesMap] = useState({})
      const [refreshing, setRefreshing] = useState(false)
      const [quoteErr, setQuoteErr] = useState('')
      const [addOpen, setAddOpen] = useState(false)
      const listRef = useRef(null)
      const rowDragRef = useRef(null) // { secid, startX, startY, active }
      const suppressRowClickRef = useRef(false)
      const [draggingSecid, setDraggingSecid] = useState(null)

      // 列表上下拖动调序（拖动超过 5px 才判定为拖拽，不影响点击切换股票）
      useEffect(() => {
        const onMove = ev => {
          const d = rowDragRef.current
          if (!d) return
          if (!d.active) {
            if (Math.hypot(ev.clientX - d.startX, ev.clientY - d.startY) < 5) return
            d.active = true
            setDraggingSecid(d.secid)
            setSettings(prev => (prev.sortBy === 'default' ? prev : { ...prev, sortBy: 'default' }))
            document.body.style.userSelect = 'none'
          }
          const listEl = listRef.current
          if (!listEl) return
          const box = listEl.getBoundingClientRect()
          if (ev.clientY < box.top + 32) listEl.scrollTop -= 10
          else if (ev.clientY > box.bottom - 32) listEl.scrollTop += 10
          const rows = Array.from(listEl.querySelectorAll('.st-watch-row[data-secid]'))
          let targetIndex = 0
          for (const row of rows) {
            if (row.getAttribute('data-secid') === d.secid) continue
            const r = row.getBoundingClientRect()
            if (ev.clientY > r.top + r.height / 2) targetIndex++
          }
          setWatchlist(prev => reorderWatchlist(prev, d.secid, targetIndex))
        }
        const onUp = () => {
          const d = rowDragRef.current
          if (!d) return
          if (d.active) {
            suppressRowClickRef.current = true
            setTimeout(() => { suppressRowClickRef.current = false }, 60)
          }
          rowDragRef.current = null
          setDraggingSecid(null)
          document.body.style.userSelect = ''
        }
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
        window.addEventListener('pointercancel', onUp)
        return () => {
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onUp)
          window.removeEventListener('pointercancel', onUp)
          document.body.style.userSelect = ''
        }
      }, [])

      const handleRowPointerDown = (e, secid) => {
        if (e.button !== 0) return
        if (e.target && e.target.closest && e.target.closest('.st-watch-remove')) return
        rowDragRef.current = { secid, startX: e.clientX, startY: e.clientY, active: false }
      }

      // 记忆设置
      useEffect(() => {
        try { localStorage.setItem(LS_PREFS, JSON.stringify(settings)) } catch { /* ignore */ }
      }, [settings])
      useEffect(() => {
        try { localStorage.setItem(LS_WATCHLIST, JSON.stringify(watchlist)) } catch { /* ignore */ }
      }, [watchlist])

      // 保证 selectedSecid 指向列表中有效的标的
      useEffect(() => {
        if (!watchlist.length) return
        const exists = watchlist.some(w => w.secid === selectedSecid)
        if (!exists) setSelectedSecid(watchlist[0].secid)
      }, [watchlist, selectedSecid])

      useEffect(() => {
        try { localStorage.setItem(LS_SELECTED, selectedSecid || '') } catch { /* ignore */ }
      }, [selectedSecid])

      const updateSettings = useCallback(patch => {
        setSettings(prev => ({ ...prev, ...patch }))
      }, [])

      const refreshQuotes = useCallback(async (manual) => {
        if (!watchlist.length) { setQuotesMap({}); return }
        if (manual) setRefreshing(true)
        try {
          const secids = watchlist.map(w => w.secid).join(',')
          const data = await apiGet('/quotes?secids=' + encodeURIComponent(secids))
          const map = {}
          for (const q of (data.items || [])) map[q.secid] = q
          setQuotesMap(prev => ({ ...prev, ...map }))
          setQuoteErr('')
          // 同时把搜索/识别时带回来的最新名称同步一下
          setWatchlist(prev => prev.map(w => {
            const q = map[w.secid]
            return q && q.name && q.name !== w.name ? { ...w, name: q.name, typeLabel: q.typeLabel || w.typeLabel } : w
          }))
        } catch (err) {
          setQuoteErr(err.message || String(err))
        } finally {
          if (manual) setRefreshing(false)
        }
      }, [watchlist])

      useEffect(() => {
        refreshQuotes(true)
      }, [watchlist.length > 0 ? watchlist.map(w => w.secid).join(',') : ''])

      // 3 秒轮询行情
      useEffect(() => {
        if (!settings.autoRefresh || !watchlist.length) return undefined
        const timer = setInterval(() => {
          if (!document.hidden) refreshQuotes(false)
        }, 3000)
        return () => clearInterval(timer)
      }, [settings.autoRefresh, refreshQuotes, watchlist.length])

      // 后台预取所有自选股的常用图表数据（日/当前周期/分时等），闲时并发 2 路限速拉取并定时补新
      useEffect(() => {
        const secids = watchlist.map(w => w.secid)
        if (!secids.length) return undefined
        const plan = buildPrefetchPlan(secids, selectedSecid, settings.period, settings.fq)
        let cancelled = false
        let running = false
        const runBatch = async () => {
          if (running || cancelled) return
          running = true
          try {
            for (let i = 0; i < plan.length && !cancelled; i += 2) {
              if (document.hidden) {
                i -= 2
                await new Promise(r => setTimeout(r, 1500))
                continue
              }
              const batch = plan.slice(i, i + 2)
              await Promise.all(batch.map(async item => {
                const cached = CHART_CACHE.get(item.key)
                if (isChartEntryFresh(cached, item.period, Date.now(), isMarketSessionNow())) return
                try { await loadChartCached(item.secid, item.period, item.fq, { force: true }) } catch { /* 预取失败静默忽略 */ }
              }))
              await new Promise(r => setTimeout(r, 200))
            }
          } finally {
            running = false
          }
        }
        runBatch()
        const timer = setInterval(runBatch, 10000)
        return () => { cancelled = true; clearInterval(timer) }
      }, [watchlist, selectedSecid, settings.period, settings.fq])

      const handleAddBatch = useCallback(items => {
        setWatchlist(prev => {
          const seen = new Set(prev.map(p => p.secid))
          const next = prev.slice()
          const added = []
          for (const it of items) {
            if (!it || !it.secid || seen.has(it.secid)) continue
            seen.add(it.secid)
            const row = { secid: it.secid, code: it.code, name: it.name, typeLabel: it.typeLabel || '' }
            next.push(row)
            added.push(row)
          }
          if (added.length) setSelectedSecid(added[0].secid)
          return next
        })
      }, [])

      const handleRemove = (secid, e) => {
        if (e) e.stopPropagation()
        setWatchlist(prev => prev.filter(w => w.secid !== secid))
        setQuotesMap(prev => {
          const copy = { ...prev }
          delete copy[secid]
          return copy
        })
      }

      const [costModalSecid, setCostModalSecid] = useState(null)
      const handleSaveCost = useCallback((secid, cost, amount) => {
        const clean = cost && Number.isFinite(cost) && cost > 0 ? cost : undefined
        const cleanAmt = amount && Number.isFinite(amount) && amount > 0 ? amount : undefined
        setWatchlist(prev => prev.map(w => w.secid === secid ? { ...w, cost: clean, amount: cleanAmt } : w))
        if (clean) setSettings(prev => (prev.costLinesOn ? prev : { ...prev, costLinesOn: true }))
      }, [])
      const activeCostLines = useMemo(
        () => resolveCostLines(watchlist, selectedSecid, settings, quotesMap),
        [watchlist, selectedSecid, settings.costLinesOn, settings.costLinesMode, settings.costLineSelected, quotesMap]
      )
      const costCandidates = useMemo(() => watchlist.filter(hasCostValue), [watchlist])
      const costModalTarget = costModalSecid ? (watchlist.find(w => w.secid === costModalSecid) || null) : null

      const sortedWatchlist = useMemo(() => {
        const arr = watchlist.map(w => ({ meta: w, quote: quotesMap[w.secid] || null }))
        if (settings.sortBy === 'pctDesc') arr.sort((a, b) => ((b.quote && b.quote.pctChange) ?? -999) - ((a.quote && a.quote.pctChange) ?? -999))
        else if (settings.sortBy === 'pctAsc') arr.sort((a, b) => ((a.quote && a.quote.pctChange) ?? 999) - ((b.quote && b.quote.pctChange) ?? 999))
        return arr
      }, [watchlist, quotesMap, settings.sortBy])

      const activeItemMeta = watchlist.find(w => w.secid === selectedSecid) || null
      const activeQuote = selectedSecid ? quotesMap[selectedSecid] || null : null
      // 初次选中某个标的后即使它尚未进入列表行情，也补一次详情报价
      useEffect(() => {
        if (!selectedSecid || quotesMap[selectedSecid]) return
        apiGet('/quote?secid=' + encodeURIComponent(selectedSecid))
          .then(data => setQuotesMap(prev => ({ ...prev, [selectedSecid]: data.quote })))
          .catch(() => {})
      }, [selectedSecid, quotesMap])

      return h('div', { className: 'st-root' },
        // 左侧列表栏
        h('aside', { className: 'st-left-pane' },
          h('div', { className: 'st-left-header' },
            h('div', { className: 'st-left-title-wrap' },
              h('span', { className: 'st-left-title' }, '自选股'),
              h('span', { className: 'st-count-badge' }, watchlist.length)
            ),
            h('button', {
              type: 'button',
              className: 'st-btn st-btn-primary st-add-btn',
              onClick: () => setAddOpen(true),
              title: '按名称/代码搜索添加，或导入图片识别批量添加',
            }, h(PlusIcon), h('span', null, '添加'))
          ),
          h('div', { className: 'st-left-toolbar' },
            h('select', {
              className: 'st-select-sm st-sort-select',
              value: settings.sortBy,
              onChange: e => updateSettings({ sortBy: e.target.value }),
              title: '自定义排序时可直接上下拖动列表项调整顺序，顺序自动记忆',
            },
              h('option', { value: 'default' }, '自定义排序'),
              h('option', { value: 'pctDesc' }, '涨幅从高到低'),
              h('option', { value: 'pctAsc' }, '跌幅从低到高')
            ),
            h('span', { className: 'st-left-sub-col' }, '最新价 / 涨跌')
          ),
          h('div', { className: 'st-watchlist', ref: listRef },
            !watchlist.length
              ? h('div', { className: 'st-list-empty' },
                  h('div', { className: 'st-list-empty-title' }, '列表为空'),
                  h('div', { className: 'st-list-empty-sub' }, '点击上方「+ 添加」搜索或导入图片添加自选股'))
              : sortedWatchlist.map(({ meta, quote }) => {
                  const isActive = meta.secid === selectedSecid
                  const pct = quote ? quote.pctChange : 0
                  const chg = quote ? quote.change : 0
                  const dColor = colorForDiff(chg, 'var(--st-text)')
                  const digits = priceDigits(quote || meta)
                  return h('div', {
                    key: meta.secid,
                    'data-secid': meta.secid,
                    className: 'st-watch-row' + (hasCostValue(meta) ? ' has-cost' : '') + (isActive ? ' is-selected' : '') + (draggingSecid === meta.secid ? ' is-dragging' : ''),
                    onPointerDown: e => handleRowPointerDown(e, meta.secid),
                    onClick: () => { if (!suppressRowClickRef.current) setSelectedSecid(meta.secid) },
                    title: '点击切换详情；上下拖动可调整顺序（自动记忆）',
                    role: 'button',
                    tabIndex: 0,
                    onKeyDown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedSecid(meta.secid) } },
                  },
                    h('div', { className: 'st-watch-left' },
                      h('div', { className: 'st-watch-name-line' },
                        h('span', { className: 'st-watch-name' }, (quote && quote.name) || meta.name),
                        (meta.typeLabel === 'ETF' || meta.typeLabel === '指数')
                          ? h('span', { className: 'st-mini-tag' }, meta.typeLabel === 'ETF' ? 'ETF' : '指') : null
                      ),
                      h('div', { className: 'st-watch-code' }, meta.code),
                      hasCostValue(meta)
                        ? h('div', {
                            className: 'st-watch-cost-line',
                            title: '成本价与浮动盈亏（修改成本请在右侧详情区操作）',
                          },
                            h('span', { className: 'st-watch-cost-val' }, '成本 ' + fmtPrice(meta.cost, digits)),
                            quote && quote.price
                              ? h('span', { className: 'st-watch-cost-pnl', style: { color: colorForDiff(quote.price - meta.cost) } },
                                  (quote.price - meta.cost >= 0 ? '+' : '') + (((quote.price - meta.cost) / meta.cost) * 100).toFixed(2) + '%')
                              : null
                          )
                        : null
                    ),
                    h('div', { className: 'st-watch-right' },
                      h('div', { className: 'st-watch-price', style: { color: dColor } }, quote ? fmtPrice(quote.price, digits) : '--'),
                      h('div', { className: 'st-watch-pct', style: { color: dColor, background: trendBg(pct) } },
                        quote ? (pct > 0 ? '+' : '') + pct.toFixed(2) + '%' : '--')
                    ),
                    h('button', {
                      type: 'button',
                      className: 'st-watch-remove',
                      title: '移出自选',
                      onPointerDown: e => e.stopPropagation(),
                      onClick: e => handleRemove(meta.secid, e),
                    }, '×')
                  )
                })
          ),
          h('div', { className: 'st-left-footer' },
            quoteErr ? h('span', { className: 'st-err-inline' }, '行情连接异常，重试中') : h('span', null, 'A股实时行情 · 每3秒刷新')
          )
        ),

        // 右侧详情模块
        h('main', { className: 'st-right-pane' },
          activeItemMeta
            ? h(React.Fragment, null,
                h(QuoteHeaderCard, {
                  item: activeItemMeta,
                  quote: activeQuote,
                  autoRefresh: settings.autoRefresh,
                  onToggleAuto: v => updateSettings({ autoRefresh: v }),
                  onRefresh: () => { refreshQuotes(true) },
                  refreshing,
                  onEditCost: item => setCostModalSecid(item.secid),
                }),
                h(ChartSection, {
                  // 切换标的时通过 key 重置内部视图；切换周期时保留组件与偏好
                  key: activeItemMeta.secid,
                  quote: activeQuote || { secid: activeItemMeta.secid, code: activeItemMeta.code, typeLabel: activeItemMeta.typeLabel, priceDigits: 2 },
                  settings,
                  onUpdateSettings: updateSettings,
                  costLines: activeCostLines,
                  costCandidates,
                  selectedSecid,
                })
              )
            : h('div', { className: 'st-right-empty' },
                h('div', { className: 'st-right-empty-icon' }, h(PanelIcon, { size: 44 })),
                h('div', { className: 'st-right-empty-title' }, 'A股趋势看板'),
                h('div', { className: 'st-right-empty-sub' }, '在左侧点击「+ 添加」搜索股票代码/名称，或导入图片批量识别添加自选标的。'))
        ),

        addOpen
          ? h(AddModal, {
              existingSecids: watchlist.map(w => w.secid),
              onClose: () => setAddOpen(false),
              onAddBatch: handleAddBatch,
            })
          : null,
        costModalTarget
          ? h(CostModal, {
              item: costModalTarget,
              quote: quotesMap[costModalTarget.secid] || null,
              onSave: handleSaveCost,
              onClose: () => setCostModalSecid(null),
            })
          : null
      )
    }

    const CSS_TEXT = `
.st-root {
  --st-bg: var(--dsw-alias-bg-base, #ffffff);
  --st-card: var(--dsw-alias-bg-layer-1, #ffffff);
  --st-layer-1: var(--dsw-alias-bg-layer-1, #ffffff);
  --st-layer-2: var(--dsw-alias-bg-layer-2, rgba(128, 128, 128, 0.08));
  --st-soft-fill: color-mix(in srgb, var(--dsw-alias-label-primary, #1f2329) 6%, transparent);
  --st-soft-fill-strong: color-mix(in srgb, var(--dsw-alias-label-primary, #1f2329) 11%, transparent);
  --st-border: var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  --st-border-strong: var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.26));
  --st-text: var(--dsw-alias-label-primary, #1f2329);
  --st-muted: var(--dsw-alias-label-secondary, #8a8f99);
  --st-brand: var(--dsw-alias-brand-primary, #1f2329);
  --st-on-brand: var(--dsw-alias-bg-base, #ffffff);
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--st-bg);
  color: var(--st-text);
  font-family: inherit;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  box-sizing: border-box;
}
.st-root *, .st-root *::before, .st-root *::after { box-sizing: border-box; }
.st-root button, .st-root input, .st-root select { font-family: inherit; }

/* 左侧列表 */
.st-left-pane {
  width: 266px;
  flex: 0 0 266px;
  display: flex;
  flex-direction: column;
  height: 100%;
  border-right: 1px solid var(--st-border);
  background: var(--st-bg);
  min-height: 0;
}
.st-left-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px 14px 10px;
}
.st-left-title-wrap { display: flex; align-items: center; gap: 8px; }
.st-left-title { font-size: 15px; font-weight: 650; }
.st-count-badge {
  font-size: 11px; padding: 1px 7px; border-radius: 10px;
  background: var(--st-soft-fill); color: var(--st-muted); font-weight: 500;
}
.st-left-toolbar {
  display: flex; align-items: center; justify-content: space-between;
  padding: 0 14px 10px; border-bottom: 1px solid var(--st-border);
}
.st-left-sub-col { font-size: 11px; color: var(--st-muted); }
.st-sort-select { max-width: 116px; }
.st-watchlist {
  flex: 1; min-height: 0; overflow-y: auto; padding: 6px 8px;
  scrollbar-width: thin; scrollbar-color: var(--st-border-strong) transparent;
}
.st-watch-row {
  position: relative; display: flex; align-items: center; justify-content: space-between;
  gap: 8px; padding: 10px 10px; border-radius: 8px; cursor: grab;
  border: 1px solid transparent; transition: background 0.12s ease;
  user-select: none; margin-bottom: 2px; touch-action: none;
}
.st-watch-row:hover { background: var(--st-soft-fill); }
.st-watch-row.is-dragging {
  cursor: grabbing; opacity: 0.88; background: var(--st-layer-1);
  border-color: var(--st-border-strong); box-shadow: 0 8px 20px rgba(0,0,0,0.16); z-index: 3;
}
.st-watch-row.is-selected {
  background: var(--st-soft-fill-strong);
  border-color: color-mix(in srgb, var(--st-brand) 22%, transparent);
}
.st-watch-left { min-width: 0; }
.st-watch-name-line { display: flex; align-items: center; gap: 5px; margin-bottom: 4px; }
.st-watch-name {
  font-size: 13.5px; font-weight: 600; color: var(--st-text);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 118px;
}
.st-mini-tag {
  font-size: 10px; line-height: 1; padding: 2px 4px; border-radius: 4px;
  color: var(--st-muted); background: var(--st-soft-fill); flex: 0 0 auto;
}
.st-watch-code { font-size: 11.5px; color: var(--st-muted); font-family: ui-monospace, Consolas, monospace; }
.st-watch-right { text-align: right; flex: 0 0 auto; padding-right: 12px; }
.st-watch-price { font-size: 14px; font-weight: 650; margin-bottom: 4px; }
.st-watch-pct {
  display: inline-block; font-size: 11.5px; font-weight: 600;
  padding: 2px 6px; border-radius: 5px; min-width: 58px; text-align: center;
}
.st-watch-remove {
  position: absolute; top: 4px; right: 4px; width: 18px; height: 18px;
  border: none; background: transparent; color: var(--st-muted); cursor: pointer;
  border-radius: 4px; font-size: 14px; line-height: 1; display: none;
  align-items: center; justify-content: center; padding: 0;
}
.st-watch-row:hover .st-watch-remove { display: flex; }
.st-watch-remove:hover { background: var(--st-soft-fill-strong); color: ${UP_COLOR}; }

/* 成本线：列表蓝色高亮与编辑入口 */
.st-watch-row.has-cost {
  background: color-mix(in srgb, #3b82f6 11%, transparent);
  border-color: rgba(59, 130, 246, 0.4);
  box-shadow: inset 3px 0 0 #3b82f6;
}
.st-watch-row.has-cost:hover { background: color-mix(in srgb, #3b82f6 16%, transparent); }
.st-watch-row.has-cost.is-selected {
  background: color-mix(in srgb, #3b82f6 19%, transparent);
  border-color: rgba(59, 130, 246, 0.75);
}
.st-watch-cost-line {
  display: flex; align-items: center; gap: 7px; margin-top: 3px;
  font-size: 11px; line-height: 1.3;
}
.st-watch-cost-val { color: #3b82f6; font-weight: 600; }
.st-watch-cost-pnl { font-weight: 600; }
.st-cost-bar { display: flex; align-items: center; gap: 10px; margin-top: 10px; flex-wrap: wrap; }
.st-cost-pill {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 4px 11px; border-radius: 999px; font-size: 12px; font-weight: 600;
  color: #2563eb; background: rgba(59, 130, 246, 0.12); border: 1px solid rgba(59, 130, 246, 0.35); cursor: pointer;
}
.st-cost-pill:hover { background: rgba(59, 130, 246, 0.18); }
.st-cost-pill-dot { width: 7px; height: 7px; border-radius: 50%; background: #3b82f6; }
.st-cost-pill-pnl { font-weight: 700; }
.st-cost-pill-amt { font-weight: 600; color: #1d4ed8; }
.st-cost-amt-label { margin-top: 12px; }
.st-cost-amt-preview { margin-top: 4px; color: #1d4ed8; font-weight: 550; }
.st-cost-amt-sub { font-size: 12px; color: var(--st-muted); }
.st-cost-set-btn { border-color: rgba(59, 130, 246, 0.35); color: #2563eb; }

.st-cost-group { position: relative; display: flex; align-items: center; gap: 4px; }
.st-cost-more-btn { padding: 4px 8px; font-size: 12px; }
.st-cost-popover {
  position: absolute; top: calc(100% + 6px); left: 0; z-index: 40; width: 262px;
  background: var(--st-bg); color: var(--st-text);
  border: 1px solid var(--st-border-strong); border-radius: 10px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.18); padding: 8px;
}
.st-cost-pop-title { font-size: 12px; font-weight: 650; padding: 4px 6px 8px; }
.st-cost-radio-row {
  display: flex; align-items: center; gap: 8px; padding: 6px 6px; font-size: 12.5px;
  border-radius: 6px; cursor: pointer;
}
.st-cost-radio-row:hover, .st-cost-check-row:hover { background: var(--st-soft-fill); }
.st-cost-pop-divider { height: 1px; background: var(--st-border); margin: 6px 2px; }
.st-cost-check-list { max-height: 200px; overflow-y: auto; display: flex; flex-direction: column; gap: 1px; }
.st-cost-check-row {
  display: flex; align-items: center; gap: 8px; padding: 6px; font-size: 12px; border-radius: 6px; cursor: pointer;
}
.st-cost-check-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 550; }
.st-cost-check-val { color: #2563eb; font-weight: 600; }
.st-cost-pop-empty { font-size: 11.5px; color: var(--st-muted); line-height: 1.6; padding: 6px; }

.st-cost-modal { width: 440px; }
.st-cost-modal-body { padding: 14px 20px 18px; }
.st-cost-modal-sub { font-size: 12.5px; color: var(--st-muted); margin-bottom: 14px; }
.st-cost-input-label { display: block; font-size: 12.5px; font-weight: 550; margin-bottom: 7px; }
.st-cost-input-row { display: flex; align-items: center; gap: 8px; }
.st-cost-input-row .st-btn { flex-shrink: 0; white-space: nowrap; }
.st-cost-err { color: ${UP_COLOR}; font-size: 12px; margin-top: 8px; }
.st-cost-preview { font-size: 12.5px; color: var(--st-muted); margin-top: 12px; line-height: 1.6; }
.st-left-footer {
  padding: 9px 14px; border-top: 1px solid var(--st-border);
  font-size: 11px; color: var(--st-muted);
}
.st-err-inline { color: ${UP_COLOR}; }
.st-list-empty { padding: 34px 12px; text-align: center; }
.st-list-empty-title { font-weight: 600; margin-bottom: 6px; }
.st-list-empty-sub { font-size: 12px; color: var(--st-muted); line-height: 1.6; }

/* 右侧详情 */
.st-right-pane {
  flex: 1; min-width: 0; height: 100%; overflow-y: auto; overflow-x: hidden;
  padding: 16px 20px 24px; display: flex; flex-direction: column; gap: 12px;
  scrollbar-width: thin; scrollbar-color: var(--st-border-strong) transparent;
}
.st-card {
  background: var(--st-card);
  border: 1px solid var(--st-border);
  border-radius: 12px;
  flex-shrink: 0;
}
.st-quote-card { padding: 20px 24px 14px; }
.st-quote-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 28px; flex-wrap: wrap; }
.st-quote-left { min-width: 240px; }
.st-quote-name-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.st-quote-name { margin: 0; font-size: 26px; font-weight: 700; letter-spacing: 0.2px; }
.st-added-pill {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 500;
  background: var(--st-soft-fill); color: var(--st-muted);
}
.st-quote-sub { display: flex; align-items: center; gap: 14px; margin-top: 8px; color: var(--st-muted); }
.st-quote-code { font-family: ui-monospace, Consolas, monospace; font-size: 13px; }
.st-quote-type { font-size: 13px; }
.st-price-row { display: flex; align-items: center; gap: 14px; margin-top: 12px; }
.st-big-price { font-size: 38px; font-weight: 750; line-height: 1.1; letter-spacing: -0.5px; }
.st-delta-col { display: flex; flex-direction: column; gap: 4px; }
.st-delta-change { font-size: 12px; font-weight: 600; }
.st-delta-badge { font-size: 12px; font-weight: 650; padding: 2px 7px; border-radius: 6px; }
.st-quote-status-row { display: flex; align-items: center; gap: 7px; margin-top: 12px; font-size: 12.5px; }
.st-status-dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; }
.st-status-text { font-weight: 550; }
.st-status-time { color: var(--st-muted); margin-left: 4px; }

.st-metrics-grid {
  flex: 1; min-width: 340px; max-width: 560px;
  display: grid; grid-template-columns: repeat(3, minmax(96px, 1fr));
  row-gap: 18px; column-gap: 28px; padding-top: 4px;
}
.st-metric-label { font-size: 12px; color: var(--st-muted); margin-bottom: 6px; }
.st-metric-value { font-size: 16px; font-weight: 600; }

.st-quote-footer {
  display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;
  margin-top: 16px; padding-top: 10px; border-top: 1px dashed var(--st-border);
}
.st-source-note { font-size: 11.5px; color: var(--st-muted); }
.st-footer-actions { display: flex; align-items: center; gap: 12px; }
.st-auto-label { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--st-muted); cursor: pointer; }

/* 通用按钮 */
.st-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  border: 1px solid var(--st-border-strong); background: var(--st-layer-1); color: var(--st-text);
  border-radius: 8px; padding: 7px 14px; font-size: 13px; font-weight: 550; cursor: pointer;
  transition: opacity 0.15s ease, background 0.15s ease;
}
.st-btn:hover:not(:disabled) { background: var(--st-soft-fill); }
.st-btn:disabled { opacity: 0.5; cursor: default; }
.st-btn-sm { padding: 5px 10px; font-size: 12px; border-radius: 6px; }
.st-btn-primary { background: var(--st-brand); color: var(--st-on-brand); border-color: var(--st-brand); }
.st-btn-primary:hover:not(:disabled) { background: var(--st-brand); opacity: 0.9; }
.st-add-btn { padding: 6px 12px; border-radius: 8px; }
.st-icon-btn {
  width: 28px; height: 28px; border-radius: 6px; border: none; background: transparent;
  color: var(--st-muted); font-size: 20px; cursor: pointer; line-height: 1;
}
.st-icon-btn:hover { background: var(--st-soft-fill); color: var(--st-text); }

/* 图表卡片 */
.st-chart-card { padding: 12px 14px 14px; }
.st-period-bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.st-seg-group {
  display: inline-flex; align-items: center; gap: 2px;
  background: var(--st-soft-fill); padding: 3px; border-radius: 9px;
}
.st-seg-btn {
  border: none; background: transparent; color: var(--st-muted);
  padding: 5px 13px; border-radius: 7px; font-size: 12.5px; font-weight: 550; cursor: pointer;
}
.st-seg-btn:hover { color: var(--st-text); }
.st-seg-btn.is-active { background: var(--st-layer-1); color: var(--st-text); box-shadow: 0 1px 3px rgba(0,0,0,0.12); }
.st-overlay-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.st-overlay-label { font-size: 12px; color: var(--st-muted); margin-right: 2px; }
.st-chip {
  display: inline-flex; align-items: center; gap: 5px;
  border: 1px solid var(--st-border); background: transparent; color: var(--st-muted);
  padding: 4px 9px; border-radius: 6px; font-size: 12px; font-weight: 550; cursor: pointer;
}
.st-chip:hover { color: var(--st-text); border-color: var(--st-border-strong); }
.st-chip.is-active {
  color: var(--st-text);
  background: var(--st-soft-fill-strong);
  border-color: var(--st-border-strong);
}
.st-dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; }
.st-chip-sep { width: 1px; height: 16px; background: var(--st-border-strong); margin: 0 2px; }
.st-chart-right-tools { margin-left: auto; display: flex; align-items: center; gap: 6px; }
.st-select-sm {
  font-size: 12px; padding: 4px 7px; border-radius: 6px;
  border: 1px solid var(--st-border); background: var(--st-layer-1); color: var(--st-text);
  outline: none; cursor: pointer;
}
.st-muted-text { font-size: 12px; color: var(--st-muted); }

.st-legend-row {
  display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
  padding: 8px 4px 4px; font-size: 11.5px; color: var(--st-muted); min-height: 22px;
}
.st-legend-item b { font-weight: 600; }
.st-legend-date { color: var(--st-text); font-weight: 600; }
.st-legend-hint, .st-chart-tip { font-size: 11px; color: var(--st-muted); }
.st-chart-body { position: relative; width: 100%; }
.st-canvas-wrap { width: 100%; position: relative; }
.st-main-chart-wrap { height: 348px; }
.st-sub-chart-wrap { height: 142px; }
.st-sub-header { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 4px; border-top: 1px solid var(--st-border); padding-top: 8px; }
.st-sub-btn { padding: 4px 11px; font-size: 12px; }
.st-sub-header .st-sub-legend { flex: 1; padding: 0; }
.st-sub-header .st-chart-tip { margin-left: auto; }

/* 时间线进度条 */
.st-timeline { margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--st-border); user-select: none; }
.st-tl-track {
  position: relative; height: 32px; border-radius: 7px; overflow: hidden;
  background: var(--st-soft-fill); border: 1px solid var(--st-border); cursor: pointer; touch-action: none;
}
.st-tl-spark { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.st-tl-spark polyline { stroke: var(--st-muted); stroke-width: 1.2; opacity: 0.55; vector-effect: non-scaling-stroke; }
.st-tl-mask { position: absolute; top: 0; bottom: 0; background: rgba(128,128,128,0.15); pointer-events: none; }
.st-tl-thumb {
  position: absolute; top: 0; bottom: 0; box-sizing: border-box;
  border: 1.5px solid color-mix(in srgb, var(--st-brand) 65%, transparent);
  background: color-mix(in srgb, var(--st-brand) 9%, transparent);
  border-radius: 6px; cursor: grab; touch-action: none;
  display: flex; align-items: center; justify-content: center;
}
.st-tl-thumb:active { cursor: grabbing; }
.st-tl-thumb:focus-visible { outline: 2px solid var(--st-brand); outline-offset: -2px; }
.st-tl-handle { position: absolute; top: 0; bottom: 0; width: 9px; cursor: ew-resize; z-index: 2; }
.st-tl-handle-l { left: -2px; }
.st-tl-handle-r { right: -2px; }
.st-tl-grip { display: inline-flex; gap: 2.5px; pointer-events: none; }
.st-tl-grip i { display: block; width: 1.5px; height: 12px; border-radius: 1px; background: var(--st-muted); }
.st-tl-dates {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: 10.5px; color: var(--st-muted); padding: 4px 2px 0;
}
.st-tl-cur { color: var(--st-text); font-weight: 500; }

.st-chart-overlay {
  position: absolute; inset: 0; z-index: 2;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
  background: color-mix(in srgb, var(--st-bg) 72%, transparent);
  color: var(--st-muted); font-size: 13px; border-radius: 8px;
}
.st-spinner {
  width: 22px; height: 22px; border-radius: 50%;
  border: 2.5px solid var(--st-border-strong); border-top-color: var(--st-brand);
  animation: st-spin 0.8s linear infinite;
}
@keyframes st-spin { to { transform: rotate(360deg); } }
.st-error-text { color: ${UP_COLOR}; }

/* 弹窗 */
.st-modal-backdrop {
  position: fixed; inset: 0; z-index: 9999;
  background: rgba(0, 0, 0, 0.42); backdrop-filter: blur(2px);
  display: flex; align-items: center; justify-content: center; padding: 24px;
}
.st-modal {
  width: 580px; max-width: 96vw; max-height: 86vh;
  display: flex; flex-direction: column;
  background: var(--st-bg); color: var(--st-text);
  border: 1px solid var(--st-border-strong); border-radius: 14px;
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.28);
  overflow: hidden;
}
.st-modal-header { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px 8px; }
.st-modal-title { margin: 0; font-size: 16px; font-weight: 650; }
.st-modal-tabs { display: flex; gap: 20px; padding: 0 20px; border-bottom: 1px solid var(--st-border); }
.st-modal-tab {
  border: none; background: transparent; color: var(--st-muted); padding: 10px 2px;
  font-size: 13px; font-weight: 550; cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -1px;
}
.st-modal-tab.is-active { color: var(--st-text); border-bottom-color: var(--st-brand); font-weight: 650; }
.st-modal-body { padding: 16px 20px; overflow-y: auto; min-height: 280px; max-height: calc(86vh - 170px); scrollbar-width: thin; }
.st-modal-footer { display: flex; justify-content: flex-end; gap: 10px; padding: 12px 20px; border-top: 1px solid var(--st-border); }

.st-input {
  width: 100%; padding: 10px 12px; border-radius: 8px; font-size: 13.5px;
  border: 1px solid var(--st-border-strong); background: var(--st-layer-1); color: var(--st-text); outline: none;
}
.st-input:focus { border-color: var(--st-brand); }
.st-search-status { min-height: 24px; padding: 6px 2px 4px; font-size: 12px; }
.st-search-results { display: flex; flex-direction: column; gap: 4px; }
.st-search-row {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 10px 12px; border-radius: 9px; border: 1px solid var(--st-border); background: var(--st-layer-1);
}
.st-search-name-line { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.st-search-name { font-size: 13.5px; font-weight: 600; }
.st-tag { font-size: 10.5px; padding: 1px 6px; border-radius: 4px; background: var(--st-soft-fill); color: var(--st-muted); }
.st-search-code { font-size: 11.5px; color: var(--st-muted); font-family: ui-monospace, Consolas, monospace; }
.st-search-right { display: flex; align-items: center; gap: 14px; }
.st-search-price-col { text-align: right; font-size: 12.5px; font-weight: 600; }
.st-search-pct { font-size: 11px; font-weight: 500; }

.st-dropzone {
  border: 1.5px dashed var(--st-border-strong); border-radius: 12px;
  padding: 26px 18px; text-align: center; cursor: pointer; transition: background 0.15s ease;
}
.st-dropzone:hover { background: var(--st-soft-fill); }
.st-dropzone.is-busy { cursor: progress; opacity: 0.75; }
.st-drop-title { font-size: 14px; font-weight: 600; margin-bottom: 8px; }
.st-drop-sub { font-size: 12px; color: var(--st-muted); line-height: 1.6; }
.st-ocr-error {
  margin-top: 12px; padding: 9px 12px; border-radius: 8px; font-size: 12.5px;
  color: ${UP_COLOR}; background: ${UP_BG};
}
.st-ocr-result-box { margin-top: 14px; border: 1px solid var(--st-border); border-radius: 10px; overflow: hidden; }
.st-ocr-result-bar { padding: 10px 12px; background: var(--st-soft-fill); font-size: 12.5px; font-weight: 550; }
.st-check-label { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }
.st-ocr-list { max-height: 220px; overflow-y: auto; padding: 6px; scrollbar-width: thin; }
.st-ocr-item {
  display: flex; align-items: center; gap: 10px; padding: 8px 8px; border-radius: 7px; cursor: pointer;
}
.st-ocr-item:hover { background: var(--st-soft-fill); }
.st-ocr-item-name { font-weight: 600; min-width: 90px; }
.st-ocr-item-code { color: var(--st-muted); font-family: ui-monospace, Consolas, monospace; font-size: 12px; }
.st-ocr-dup { font-size: 11px; color: var(--st-muted); margin-left: auto; }
.st-ocr-hint { margin-top: 12px; font-size: 12px; color: var(--st-muted); line-height: 1.6; }
.st-raw-details { margin-top: 12px; font-size: 12px; color: var(--st-muted); }
.st-raw-pre {
  margin-top: 8px; padding: 10px 12px; border-radius: 8px; background: var(--st-soft-fill);
  white-space: pre-wrap; word-break: break-all; max-height: 160px; overflow-y: auto;
  font-size: 11.5px; color: var(--st-text); font-family: ui-monospace, Consolas, monospace;
}

.st-empty-tip { padding: 28px 8px; text-align: center; color: var(--st-muted); font-size: 12.5px; line-height: 1.6; }
.st-right-empty {
  flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 10px; color: var(--st-muted); padding: 40px 20px;
}
.st-right-empty-title { font-size: 20px; font-weight: 700; color: var(--st-text); }
.st-right-empty-sub { font-size: 13px; max-width: 420px; text-align: center; line-height: 1.7; }

@media (max-width: 980px) {
  .st-metrics-grid { min-width: 260px; column-gap: 16px; }
}
`

    function apply(ctx) {
      ctx.effect(() => {
        const style = document.createElement('style')
        style.dataset.sotckTrend = 'true'
        style.textContent = CSS_TEXT
        document.head.appendChild(style)
        return () => { try { style.remove() } catch { /* ignore */ } }
      }, 'sotck-trend: styles')

      ctx.effect(() => ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 15,
          label: () => 'A股趋势',
        }, PanelIcon)
      ), 'sotck-trend: sidebar entry')

      ctx.effect(() => ctx.slots.inject('main', () =>
        ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
        }, StockTrendPage)
      ), 'sotck-trend: main page')
    }

    return { name: 'sotck-trend', inject: ['slots'], apply }
  }
})

