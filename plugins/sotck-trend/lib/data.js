/**
 * sotck-trend — 宿主半行情数据层（纯 Node ESM，无第三方依赖）。
 *
 * 数据源：
 *  - 实时行情快照：腾讯行情 qt.gtimg.cn（A股 Level-1 快照，字符串原样小数精度，ETF 3 位小数不丢失）；
 *    若不可用自动回退东方财富 push2.eastmoney.com。
 *  - 搜索（名称 / 代码 / 拼音首字母）：东方财富 searchapi.eastmoney.com 证券搜索联想接口。
 *  - K 线（日 / 周 / 月）：东方财富 push2his.eastmoney.com，回退腾讯 web.ifzq.gtimg.cn。
 *  - 分时（当日每分钟）：东方财富 push2.eastmoney.com trends2，回退腾讯 minute 接口。
 */

const EM_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36',
  Referer: 'https://quote.eastmoney.com/',
  Accept: '*/*',
}

const QQ_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36',
  Referer: 'https://gu.qq.com/',
  Accept: '*/*',
}

const VALID_SECID_RE = /^[01]\.\d{6}$/

export function isValidSecid(secid) {
  return typeof secid === 'string' && VALID_SECID_RE.test(secid)
}

/** 东财 secid（如 1.600519 / 0.159855 / 0.920001）转腾讯代码（sh600519 / sz159855 / bj920001）。 */
export function secidToSymbol(secid) {
  if (typeof secid !== 'string') return null
  const m = secid.match(/^(\d)\.(\d{6})$/)
  if (!m) return null
  const [, mkt, code] = m
  if (mkt === '1') return 'sh' + code
  if (code.startsWith('4') || code.startsWith('8') || code.startsWith('920')) return 'bj' + code
  return 'sz' + code
}

export function symbolToSecid(symbol) {
  const m = String(symbol || '').match(/^(sh|sz|bj)(\d{6})$/i)
  if (!m) return null
  const market = m[1].toLowerCase()
  const code = m[2]
  if (market === 'sh') return `1.${code}`
  if (market === 'bj') return `0.${code}`
  return `0.${code}`
}

async function fetchWithRetry(url, headers, { timeoutMs = 8000, retries = 1, binary = false } = {}) {
  let lastErr
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers,
        signal: AbortSignal.timeout(timeoutMs),
        cache: 'no-store',
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      if (binary) {
        const buf = Buffer.from(await res.arrayBuffer())
        return new TextDecoder('gbk').decode(buf)
      }
      return await res.text()
    } catch (err) {
      lastErr = err
      if (attempt < retries) await new Promise(r => setTimeout(r, 250))
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr))
}

async function fetchJson(url, timeoutMs = 8000, retries = 1) {
  const text = await fetchWithRetry(url, EM_HEADERS, { timeoutMs, retries })
  try {
    return JSON.parse(text)
  } catch {
    throw new Error('行情接口返回了非 JSON 内容')
  }
}

function toNum(v) {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

function formatQuoteTime(raw) {
  // raw: YYYYMMDDHHmmss (北京时间)
  const s = String(raw || '')
  if (!/^\d{14}$/.test(s)) return { iso: null, short: null, ts: null }
  const iso = `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)} ${s.slice(8, 10)}:${s.slice(10, 12)}:${s.slice(12, 14)}`
  const short = `${s.slice(4, 6)}-${s.slice(6, 8)} ${s.slice(8, 10)}:${s.slice(10, 12)}:${s.slice(12, 14)}`
  const ts = Date.parse(`${iso.replace(' ', 'T')}+08:00`)
  return { iso, short, ts: Number.isFinite(ts) ? ts : null }
}

/** 根据北京时间与行情时间计算交易状态文本。 */
export function computeMarketStatus(now = new Date(), quoteTs = null) {
  // now.getTime() 为 UTC 时间戳，加 8 小时后用 UTC 读取器即得北京时间（与本机系统时区无关）。
  const beijing = new Date(now.getTime() + 8 * 3600 * 1000)
  const day = beijing.getUTCDay()
  const minutes = beijing.getUTCHours() * 60 + beijing.getUTCMinutes()
  if (day === 0 || day === 6) return '休市'
  void quoteTs
  if (minutes >= 555 && minutes < 565) return '集合竞价' // 09:15-09:25
  if (minutes >= 565 && minutes < 570) return '盘前'
  if (minutes >= 570 && minutes < 690) return '交易中' // 09:30-11:30
  if (minutes >= 690 && minutes < 780) return '午间休市' // 11:30-13:00
  if (minutes >= 780 && minutes < 900) return '交易中' // 13:00-15:00
  if (minutes >= 900) return '已收盘'
  return '未开盘'
}

function categoryLabel(symbol, t61) {
  if (t61 === 'ETF') return 'ETF'
  if (t61 === 'LOF') return 'LOF'
  if (t61 === 'ZS') return '指数'
  if (symbol.startsWith('sh')) return '沪A'
  if (symbol.startsWith('bj')) return '北A'
  return '深A'
}

function parseTencentOne(symbol, rawPayload) {
  const p = String(rawPayload || '').split('~')
  if (p.length < 46 || !p[2]) return null
  const price = toNum(p[3]) ?? 0
  const preClose = toNum(p[4]) ?? 0
  const open = toNum(p[5]) ?? 0
  let change = toNum(p[31])
  let pctChange = toNum(p[32])
  if ((change === null || !change) && preClose > 0) change = Number((price - preClose).toFixed(4))
  if ((pctChange === null || !pctChange) && preClose > 0 && change !== null) pctChange = Number(((change / preClose) * 100).toFixed(2))
  const triple = String(p[35] || '').split('/')
  const volumeHand = toNum(p[36]) ?? toNum(triple[1]) ?? 0
  const amountYuan = (triple[2] !== undefined ? toNum(triple[2]) : null) ?? (toNum(p[37]) !== null ? toNum(p[37]) * 1e4 : null)
  const qt = formatQuoteTime(p[30])
  return {
    secid: symbolToSecid(symbol),
    symbol,
    code: p[2],
    name: p[1],
    typeLabel: categoryLabel(symbol, p[61]),
    currency: p[85] === 'HKD' ? 'HKD' : 'CNY',
    price,
    preClose,
    open,
    high: toNum(p[33]) ?? 0,
    low: toNum(p[34]) ?? 0,
    change: change ?? 0,
    pctChange: pctChange ?? 0,
    volumeHand, // 单位：手
    amountYuan, // 单位：元
    turnoverRate: toNum(p[38]), // %
    amplitude: toNum(p[43]), // %
    floatCapYi: toNum(p[44]), // 亿元
    totalCapYi: toNum(p[45]), // 亿元
    peTtm: toNum(p[39]),
    quoteTime: qt.iso,
    quoteTimeShort: qt.short,
    quoteTimestamp: qt.ts,
    marketStatus: computeMarketStatus(new Date(), qt.ts),
    source: 'tencent',
  }
}

export async function fetchTencentQuotes(secids) {
  const list = (Array.isArray(secids) ? secids : []).filter(isValidSecid)
  const unique = [...new Set(list)]
  if (!unique.length) return new Map()

  const pairs = unique.map(secid => ({ secid, symbol: secidToSymbol(secid) }))
  const result = new Map()

  const chunks = []
  for (let i = 0; i < pairs.length; i += 50) chunks.push(pairs.slice(i, i + 50))

  await Promise.all(chunks.map(async chunk => {
    const url = `https://qt.gtimg.cn/q=${chunk.map(p => p.symbol).join(',')}`
    const text = await fetchWithRetry(url, QQ_HEADERS, { timeoutMs: 8000, retries: 1, binary: true })
    const re = /v_(sh|sz|bj)(\d{6})="([^"]*)"/g
    let m
    while ((m = re.exec(text)) !== null) {
      const symbol = m[1] + m[2]
      const item = parseTencentOne(symbol, m[3])
      if (item) result.set(item.secid, item)
    }
  }))

  return result
}

async function fetchEastmoneyQuoteOne(secid) {
  const fields = 'f43,f44,f45,f46,f47,f48,f57,f58,f59,f60,f116,f168,f169,f170,f171,f86'
  const json = await fetchJson(`https://push2.eastmoney.com/api/qt/stock/get?secid=${encodeURIComponent(secid)}&fields=${fields}`, 8000, 1)
  const d = json && json.data
  if (!d || d.f57 === undefined) return null
  const code = String(d.f57)
  let digits = toNum(d.f59)
  if (digits !== 2 && digits !== 3) digits = /^(15|51|56|58|16)/.test(code) ? 3 : 2
  const scale = 10 ** digits
  const symbol = secidToSymbol(secid)
  const price = toNum(d.f43) !== null ? d.f43 / scale : 0
  const preClose = toNum(d.f60) !== null ? d.f60 / scale : 0
  const change = toNum(d.f169) !== null ? d.f169 / scale : Number((price - preClose).toFixed(digits))
  const pctChange = toNum(d.f170) !== null ? d.f170 / 100 : (preClose ? (change / preClose) * 100 : 0)
  const tsSec = toNum(d.f86)
  const dBeijing = tsSec ? new Date(tsSec * 1000 + 8 * 3600 * 1000) : null
  const iso = dBeijing ? `${dBeijing.getUTCFullYear()}-${String(dBeijing.getUTCMonth() + 1).padStart(2, '0')}-${String(dBeijing.getUTCDate()).padStart(2, '0')} ${String(dBeijing.getUTCHours()).padStart(2, '0')}:${String(dBeijing.getUTCMinutes()).padStart(2, '0')}:${String(dBeijing.getUTCSeconds()).padStart(2, '0')}` : null
  const short = iso ? iso.slice(5) : null
  return {
    secid,
    symbol,
    code,
    name: d.f58 || code,
    typeLabel: categoryLabel(symbol, /^(15|51|56|58|16)/.test(code) ? 'ETF' : ''),
    currency: 'CNY',
    price,
    preClose,
    open: toNum(d.f46) !== null ? d.f46 / scale : 0,
    high: toNum(d.f44) !== null ? d.f44 / scale : 0,
    low: toNum(d.f45) !== null ? d.f45 / scale : 0,
    change,
    pctChange,
    volumeHand: toNum(d.f47) ?? 0,
    amountYuan: toNum(d.f48),
    turnoverRate: toNum(d.f168) !== null ? d.f168 / 100 : null,
    amplitude: toNum(d.f171) !== null ? d.f171 / 100 : null,
    floatCapYi: null,
    totalCapYi: toNum(d.f116) !== null ? d.f116 / 1e8 : null,
    quoteTime: iso,
    quoteTimeShort: short,
    quoteTimestamp: tsSec ? tsSec * 1000 : null,
    marketStatus: computeMarketStatus(new Date(), tsSec ? tsSec * 1000 : null),
    source: 'eastmoney',
  }
}

export async function fetchQuotes(secids) {
  const list = [...new Set((Array.isArray(secids) ? secids : []).filter(isValidSecid))].slice(0, 200)
  if (!list.length) return []
  let map = new Map()
  try {
    map = await fetchTencentQuotes(list)
  } catch {
    map = new Map()
  }
  const missing = list.filter(s => !map.has(s))
  if (missing.length) {
    const settled = await Promise.all(missing.map(secid => fetchEastmoneyQuoteOne(secid).catch(() => null)))
    settled.forEach(item => { if (item) map.set(item.secid, item) })
  }
  return list.map(secid => map.get(secid)).filter(Boolean)
}

function emItemToSearchItem(item) {
  const secid = String(item.QuoteID || '')
  if (!isValidSecid(secid)) return null
  const code = String(item.Code || secid.split('.')[1])
  const secType = String(item.SecurityTypeName || '')
  // 聚焦 A 股、场内基金与指数，排除可转债/港股/美股等
  if (secType.includes('债')) return null
  const classify = String(item.Classify || '')
  const isFund = classify === 'Fund' || secType.includes('基金') || /^(15|16|50|51|52|56|58)/.test(code)
  const isIndex = secType.includes('指数') || (secid.startsWith('1.000') && code === '000001') || code.startsWith('399')
  let typeLabel = secType || (isFund ? '基金' : '股票')
  if (isFund && typeLabel === '基金') typeLabel = 'ETF'
  if (isIndex && typeLabel !== '指数') typeLabel = typeLabel === '沪A' || typeLabel === '深A' ? '指数' : typeLabel
  return {
    secid,
    symbol: secidToSymbol(secid),
    code,
    name: String(item.Name || code),
    pinyin: String(item.PinYin || ''),
    typeLabel,
    isFund,
    isIndex,
  }
}

async function eastmoneySuggest(query, count = 30) {
  const url = `https://searchapi.eastmoney.com/api/suggest/get?input=${encodeURIComponent(query)}&type=14&count=${count}`
  const json = await fetchJson(url, 8000, 1)
  const data = json && json.QuotationCodeTable && json.QuotationCodeTable.Data
  return Array.isArray(data) ? data : []
}

export async function searchSecurities(query) {
  const q = String(query || '').trim()
  if (!q) return []
  const raw = await eastmoneySuggest(q, 30)
  const items = []
  const seen = new Set()
  for (const row of raw) {
    const mapped = emItemToSearchItem(row)
    if (!mapped || seen.has(mapped.secid)) continue
    seen.add(mapped.secid)
    items.push(mapped)
  }
  const lower = q.toLowerCase()
  const score = (it) => {
    if (it.code === q) return 0
    if (it.name === q) return 1
    if (it.code.startsWith(q)) return 2
    if (it.pinyin.toLowerCase().startsWith(lower)) return 3
    return 4
  }
  items.sort((a, b) => score(a) - score(b) || a.code.localeCompare(b.code))

  // 附带实时价格与涨跌幅（失败不影响搜索结果）
  try {
    const quotes = await fetchQuotes(items.slice(0, 20).map(i => i.secid))
    const qMap = new Map(quotes.map(qt => [qt.secid, qt]))
    for (const it of items.slice(0, 20)) {
      const qt = qMap.get(it.secid)
      if (qt) {
        it.price = qt.price
        it.pctChange = qt.pctChange
      }
    }
  } catch {
    // 忽略价格补充失败
  }
  return items.slice(0, 20)
}

/** 用 6 位代码精确解析标的（用于图片识别结果校验，避免误加）。 */
export async function resolveExactCode(code, exchangeHint = null) {
  if (!/^\d{6}$/.test(code)) return null
  const raw = await eastmoneySuggest(code, 20)
  const matches = []
  for (const row of raw) {
    const item = emItemToSearchItem(row)
    if (!item || item.code !== code) continue
    matches.push(item)
  }
  if (!matches.length) return null
  const rank = (it) => {
    if (exchangeHint === 'sh') return it.secid.startsWith('1.') ? 0 : 3
    if (exchangeHint === 'sz' || exchangeHint === 'bj') return it.secid.startsWith('0.') ? 0 : 3
    if (it.isIndex) return 4 // 默认优先个股/基金而非同名指数，例如 000001 -> 平安银行
    return 0
  }
  matches.sort((a, b) => rank(a) - rank(b))
  return matches[0]
}

export async function searchByNameCandidate(text) {
  const clean = String(text || '').trim()
  if (clean.length < 2) return null
  const raw = await eastmoneySuggest(clean, 10)
  let best = null
  let bestScore = Infinity
  for (const row of raw) {
    const item = emItemToSearchItem(row)
    if (!item) continue
    const name = item.name
    let s = Infinity
    if (name === clean) s = 0
    else if (name.includes(clean) && clean.length >= 3) s = 1
    else if (clean.includes(name) && name.length >= 3) s = 2
    else if (name === clean + 'ETF' || name.startsWith(clean + 'ETF')) s = 3
    if (s < bestScore) { bestScore = s; best = item }
  }
  return bestScore < Infinity ? best : null
}

export function parseTencentKlineJson(json, symbol, period = 'day', fqt = 1) {
  const fqtVal = [0, 1, 2].includes(Number(fqt)) ? Number(fqt) : 1
  const node = json && json.data && json.data[symbol]
  const prefix = fqtVal === 1 ? 'qfq' : fqtVal === 2 ? 'hfq' : ''
  const preferredKey = prefix + period
  // 兼容 qfqweek/week/hfqweek/day 等字段命名，按请求周期与复权优先匹配
  const keysToTry = [preferredKey, period, `qfq${period}`, `hfq${period}`, `bfq${period}`]
  let rows = []
  for (const k of keysToTry) {
    if (node && Array.isArray(node[k]) && node[k].length) { rows = node[k]; break }
  }
  return rows.map(r => ({
    date: r[0],
    open: Number(r[1]),
    close: Number(r[2]),
    high: Number(r[3]),
    low: Number(r[4]),
    volume: Number(r[5]),
    amount: Number(r[6] || 0),
  })).filter(b => Number.isFinite(b.close) && Number.isFinite(b.open) && b.open !== 0)
}

export async function fetchKline(secid, period = 'day', fqt = 1) {
  if (!isValidSecid(secid)) throw new Error('非法的证券代码 secid')
  const kltMap = { day: 101, week: 102, month: 103 }
  const klt = kltMap[period]
  if (!klt) throw new Error(`不支持的 K 线周期: ${period}`)
  const fqtVal = [0, 1, 2].includes(Number(fqt)) ? Number(fqt) : 1
  const url = `https://push2his.eastmoney.com/api/qt/stock/kline/get?secid=${encodeURIComponent(secid)}&fields1=f1,f2,f3,f4,f5,f6&fields2=f51,f52,f53,f54,f55,f56,f57&klt=${klt}&fqt=${fqtVal}&end=20500101&lmt=500`
  try {
    // 东财 K 线主源 3.5 秒未响应即快速回退腾讯，避免冷缓存首次加载卡住十几秒
    const json = await fetchJson(url, 3500, 0)
    const klines = json && json.data && Array.isArray(json.data.klines) ? json.data.klines : []
    if (klines.length) {
      const bars = klines.map(line => {
        const a = line.split(',')
        return {
          date: a[0],
          open: Number(a[1]),
          close: Number(a[2]),
          high: Number(a[3]),
          low: Number(a[4]),
          volume: Number(a[5]),
          amount: Number(a[6]),
        }
      }).filter(b => Number.isFinite(b.close) && Number.isFinite(b.open))
      return { secid, period, fqt: fqtVal, bars, source: 'eastmoney' }
    }
  } catch (err) {
    // 继续回退腾讯 K 线
    void err
  }

  // 回退：腾讯日/周/月 K 线（字段名随周期与复权变化：qfqday/qfqweek/qfqmonth/day/week/month）
  const symbol = secidToSymbol(secid)
  const qqPeriod = period === 'day' ? 'day' : period === 'week' ? 'week' : 'month'
  const fqParam = fqtVal === 1 ? 'qfq' : fqtVal === 2 ? 'hfq' : ''
  const param = `${symbol},${qqPeriod},,,320,${fqParam}`
  const tencentUrls = [
    `https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=${param}`,
    `https://proxy.finance.qq.com/ifzqgtimg/appstock/app/fqkline/get?param=${param}`,
  ]
  for (const u of tencentUrls) {
    try {
      const text = await fetchWithRetry(u, QQ_HEADERS, { timeoutMs: 5000, retries: 1 })
      const json = JSON.parse(text)
      const bars = parseTencentKlineJson(json, symbol, qqPeriod, fqtVal)
      if (bars.length) return { secid, period, fqt: fqtVal, bars, source: 'tencent' }
    } catch { /* 尝试下一个腾讯镜像 */ }
  }
  throw new Error(`K 线数据获取失败（${secid} ${period}，东财与腾讯均暂不可用）`)
}

export async function fetchTrends(secid) {
  if (!isValidSecid(secid)) throw new Error('非法的证券代码 secid')
  const url = `https://push2.eastmoney.com/api/qt/stock/trends2/get?secid=${encodeURIComponent(secid)}&fields1=f1,f2,f3,f4,f5,f6,f7,f8&fields2=f51,f53,f56,f57,f58&iscr=0&ndays=1`
  try {
    // 东财分时偶发 4~8 秒慢响应：3.5 秒未返回即快速回退腾讯 minute 接口，避免前端长时间卡在加载中
    const json = await fetchJson(url, 3500, 0)
    const d = json && json.data
    if (d && Array.isArray(d.trends) && d.trends.length) {
      const points = d.trends.map(line => {
        const a = line.split(',')
        return {
          datetime: a[0],
          time: String(a[0]).slice(11),
          price: Number(a[1]),
          volume: Number(a[2]),
          amount: Number(a[3]),
          avgPrice: Number(a[4]),
        }
      }).filter(p => Number.isFinite(p.price))
      return {
        secid,
        preClose: Number(d.preClose),
        name: d.name || '',
        decimal: Number(d.decimal) || 2,
        points,
        source: 'eastmoney',
      }
    }
  } catch {
    // 回退腾讯分时
  }

  const symbol = secidToSymbol(secid)
  const qqUrl = `https://web.ifzq.gtimg.cn/appstock/app/minute/query?code=${symbol}`
  const text = await fetchWithRetry(qqUrl, QQ_HEADERS, { timeoutMs: 8000, retries: 1 })
  const json = JSON.parse(text)
  const node = json && json.data && json.data[symbol]
  const rawRows = node && node.data && Array.isArray(node.data.data) ? node.data.data : []
  const qtInfo = node && node.qt && node.qt[symbol]
  const preClose = qtInfo ? Number(qtInfo[4]) : 0
  let prevVol = 0
  const todayCompact = formatBeijingCompact(new Date())
  const todayDash = `${todayCompact.slice(0, 4)}-${todayCompact.slice(4, 6)}-${todayCompact.slice(6, 8)}`
  const points = rawRows.map(row => {
    const parts = String(row).trim().split(/\s+/)
    const t = parts[0] || ''
    const price = Number(parts[1])
    const cumVol = Number(parts[2] || 0)
    const cumAmt = Number(parts[3] || 0)
    const vol = Math.max(0, cumVol - prevVol)
    prevVol = cumVol
    const time = `${t.slice(0, 2)}:${t.slice(2, 4)}`
    return {
      datetime: `${todayDash} ${time}`,
      time,
      price,
      volume: vol,
      amount: 0,
      avgPrice: cumVol > 0 ? cumAmt / (cumVol * 100) : price,
    }
  }).filter(p => Number.isFinite(p.price))
  return { secid, preClose, name: '', decimal: 2, points, source: 'tencent' }
}

export function formatBeijingCompact(date) {
  const d = new Date(date.getTime() + 8 * 3600 * 1000)
  const s = d.toISOString() // UTC of shifted clock == Beijing wall time
  return s.slice(0, 10).replace(/-/g, '') + '' + s.slice(11, 16).replace(':', '')
}

/** 并发限制小工具，避免一次性并发过多请求触发数据源限流。 */
export async function mapWithConcurrency(items, concurrency, fn) {
  const out = new Array(items.length)
  let idx = 0
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (idx < items.length) {
      const i = idx++
      out[i] = await fn(items[i], i)
    }
  })
  await Promise.all(workers)
  return out
}
