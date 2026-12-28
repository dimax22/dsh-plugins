/**
 * sotck-trend — DSH 宿主半（Host half）。
 *
 * 只通过 `ctx.webServer` 注册本地 HTTP 路由供浏览器半调用；不持有任何 Cordis 特权服务，
 * 不修改核心路由、不需要额外权限。所有外部行情请求由宿主 Node 进程发出，避开浏览器 CORS 限制。
 */

import {
  fetchQuotes,
  searchSecurities,
  fetchKline,
  fetchTrends,
  isValidSecid,
} from './lib/data.js'
import { recognizeStocksFromPng } from './lib/ocr.js'

export const name = 'sotck-trend'
export const inject = ['webServer']

const ROUTE_PREFIX = '/api/sotck-trend'
const MAX_OCR_BYTES = 12 * 1024 * 1024

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

function createTtlCache() {
  const entries = new Map()
  return async function cached(key, ttlMs, fn) {
    const hit = entries.get(key)
    const now = Date.now()
    if (hit && !hit.inflight && hit.value !== undefined && hit.expiresAt > now) return hit.value
    if (hit && hit.inflight) return hit.inflight
    const prevValue = hit && hit.value
    const inflight = (async () => {
      try {
        const value = await fn()
        entries.set(key, { value, inflight: null, expiresAt: Date.now() + ttlMs })
        // 防止缓存无限增长
        if (entries.size > 600) {
          const cutoff = Date.now()
          for (const [k, v] of entries) if (v.expiresAt < cutoff && !v.inflight) entries.delete(k)
        }
        return value
      } catch (err) {
        // 上游偶发超时/失败时回退上一份可用缓存，避免前端报错白屏
        if (prevValue !== undefined) {
          entries.set(key, { value: prevValue, inflight: null, expiresAt: Date.now() + 5000 })
          return prevValue
        }
        entries.delete(key)
        throw err
      }
    })()
    entries.set(key, { value: prevValue, inflight, expiresAt: 0 })
    return inflight
  }
}

function isTradingSessionNow() {
  const bj = new Date(Date.now() + 8 * 3600 * 1000)
  const day = bj.getUTCDay()
  if (day === 0 || day === 6) return false
  const mins = bj.getUTCHours() * 60 + bj.getUTCMinutes()
  return (mins >= 9 * 60 + 15 && mins <= 11 * 60 + 35) || (mins >= 12 * 60 + 55 && mins <= 15 * 60 + 5)
}

function sendNodeJson(res, status, body, extraHeaders = {}) {
  const text = JSON.stringify(body)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...extraHeaders,
  })
  res.end(text)
}

export function apply(ctx) {
  const cached = createTtlCache()

  async function resource(request) {
    const url = new URL(request.url)
    const sub = url.pathname.slice(ROUTE_PREFIX.length) || '/'
    const q = url.searchParams

    try {
      if (sub === '/' || sub === '' || sub === '/health') {
        return jsonResponse({
          ok: true,
          name,
          sources: {
            quote: '腾讯行情 qt.gtimg.cn（实时 L1 快照，失败自动回退东方财富）',
            search: '东方财富 searchapi.eastmoney.com',
            kline: '东方财富 push2his.eastmoney.com（日/周/月 K 线）',
            trends: '东方财富 trends2（当日分时）',
            ocr: 'Windows 内置离线 OCR（WinRT Windows.Media.Ocr）',
          },
          serverTime: new Date().toISOString(),
        })
      }

      if (sub === '/search') {
        const keyword = (q.get('q') || '').trim()
        if (!keyword) return jsonResponse({ ok: true, items: [] })
        if (keyword.length > 40) return jsonResponse({ ok: false, error: '搜索关键词过长' }, 400)
        const items = await cached(`search:${keyword.toLowerCase()}`, 20000, () => searchSecurities(keyword))
        return jsonResponse({ ok: true, items })
      }

      if (sub === '/quotes') {
        const raw = (q.get('secids') || '').split(',').map(s => s.trim()).filter(Boolean)
        const secids = [...new Set(raw.filter(isValidSecid))].slice(0, 200)
        if (!secids.length) return jsonResponse({ ok: true, items: [] })
        const key = `quotes:${secids.join(',')}`
        const items = await cached(key, 2000, () => fetchQuotes(secids))
        return jsonResponse({ ok: true, items, serverTime: Date.now() })
      }

      if (sub === '/quote') {
        const secid = q.get('secid') || ''
        if (!isValidSecid(secid)) return jsonResponse({ ok: false, error: '非法的 secid' }, 400)
        const items = await cached(`quotes:${secid}`, 2000, () => fetchQuotes([secid]))
        if (!items.length) return jsonResponse({ ok: false, error: '未查询到该标的实时行情' }, 404)
        return jsonResponse({ ok: true, quote: items[0], serverTime: Date.now() })
      }

      if (sub === '/kline') {
        const secid = q.get('secid') || ''
        if (!isValidSecid(secid)) return jsonResponse({ ok: false, error: '非法的 secid' }, 400)
        const period = q.get('period') || 'day'
        if (!['day', 'week', 'month'].includes(period)) return jsonResponse({ ok: false, error: '不支持的周期（仅支持 day/week/month）' }, 400)
        const fq = Number(q.get('fq') ?? 1)
        const open = isTradingSessionNow()
        const klineTtl = period === 'day' ? (open ? 15000 : 180000) : (open ? 30000 : 300000)
        const data = await cached(`kline:${secid}:${period}:${fq}`, klineTtl, () => fetchKline(secid, period, fq))
        return jsonResponse({ ok: true, ...data })
      }

      if (sub === '/trends') {
        const secid = q.get('secid') || ''
        if (!isValidSecid(secid)) return jsonResponse({ ok: false, error: '非法的 secid' }, 400)
        const data = await cached(`trends:${secid}`, isTradingSessionNow() ? 6000 : 60000, () => fetchTrends(secid))
        return jsonResponse({ ok: true, ...data })
      }

      return jsonResponse({ ok: false, error: '未找到接口: ' + sub }, 404)
    } catch (err) {
      const message = err && err.message ? err.message : String(err)
      ctx.logger.warn(`[sotck-trend] route ${sub} failed: ${message}`)
      return jsonResponse({ ok: false, error: `行情数据获取失败：${message}` }, 502)
    }
  }

  async function ocrHandler(req, res) {
    if (req.method !== 'POST') {
      sendNodeJson(res, 405, { ok: false, error: '请使用 POST 上传图片' }, { allow: 'POST' })
      return
    }

    const chunks = []
    let total = 0
    let tooLarge = false

    req.on('data', chunk => {
      total += chunk.length
      if (total > MAX_OCR_BYTES) {
        tooLarge = true
        return
      }
      chunks.push(chunk)
    })

    req.on('error', () => {
      if (!res.writableEnded) sendNodeJson(res, 400, { ok: false, error: '读取上传内容失败' })
    })

    req.on('end', async () => {
      try {
        if (tooLarge) {
          sendNodeJson(res, 413, { ok: false, error: '图片过大（上限 12MB）' })
          return
        }
        let buffer = Buffer.concat(chunks)
        const contentType = String(req.headers['content-type'] || '')
        if (contentType.includes('application/json')) {
          const payload = JSON.parse(buffer.toString('utf8'))
          const dataUrl = String(payload.dataUrl || '')
          const idx = dataUrl.indexOf('base64,')
          if (idx === -1) throw new Error('缺少图片 base64 数据')
          buffer = Buffer.from(dataUrl.slice(idx + 7), 'base64')
        }
        if (buffer.length < 100) {
          sendNodeJson(res, 400, { ok: false, error: '图片内容为空或过小' })
          return
        }
        const result = await recognizeStocksFromPng(buffer)
        sendNodeJson(res, 200, { ok: true, ...result })
      } catch (err) {
        const message = err && err.message ? err.message : String(err)
        ctx.logger.warn(`[sotck-trend] OCR failed: ${message}`)
        if (!res.writableEnded) sendNodeJson(res, 502, { ok: false, error: `图片识别失败：${message}` })
      }
    })
  }

  ctx.effect(() => {
    const disposeResource = ctx.webServer.register({
      kind: 'prefix',
      path: ROUTE_PREFIX,
      auth: 'anonymous',
      resource,
    })
    const disposeOcr = ctx.webServer.register({
      kind: 'exact',
      path: `${ROUTE_PREFIX}/ocr`,
      auth: 'anonymous',
      handler: ocrHandler,
    })
    return () => {
      try { if (typeof disposeOcr === 'function') disposeOcr() } catch { /* ignore */ }
      try { if (typeof disposeResource === 'function') disposeResource() } catch { /* ignore */ }
    }
  }, 'sotck-trend: http routes')
}
