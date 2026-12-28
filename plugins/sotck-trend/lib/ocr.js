/**
 * sotck-trend — 图片识别批量添加标的（宿主半）。
 *
 * 流程：
 *  1. 浏览器端将任意图片转为 PNG 上传到 POST /api/sotck-trend/ocr。
 *  2. 宿主写入系统临时目录，调用 Windows 内置 WinRT OCR（Windows.Media.Ocr，中英双语，
 *     完全本地离线运行，无需安装 tesseract 或第三方包），并显式指定 PowerShell 5.1 -STA 执行。
 *  3. 只从 OCR 文本提取 6 位证券代码（兼容 OCR 多空格拆码、O->0、I/l->1 等数字误识别），
 *     绝不提取中文名称做模糊搜索，避免“绿色电力”误导入“电力指数”之类的模糊结果。
 *  4. 提取出的代码必须经东方财富接口精确匹配（返回代码与提取代码完全一致）才保留，
 *     因此日期、价格、页码等未命中真实证券代码的数字会自动丢弃。
 */

import { spawn } from 'node:child_process'
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { resolveExactCode, mapWithConcurrency } from './data.js'

const MODULE_DIR = dirname(fileURLToPath(import.meta.url))
const OCR_SCRIPT = join(MODULE_DIR, '..', 'scripts', 'ocr.ps1')

function resolveWindowsPowerShell() {
  const root = process.env.SystemRoot || process.env.WINDIR || 'C:\\Windows'
  const candidate = join(root, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  return existsSync(candidate) ? candidate : null
}

function runOcrScript(imagePath, outPath) {
  return new Promise((resolve, reject) => {
    const psExe = resolveWindowsPowerShell()
    if (!psExe) return reject(new Error('未找到 Windows PowerShell（无法调用系统内置 OCR）'))
    const child = spawn(psExe, [
      '-NoProfile', '-STA', '-ExecutionPolicy', 'Bypass',
      '-File', OCR_SCRIPT,
      '-ImagePath', imagePath,
      '-OutPath', outPath,
    ], { windowsHide: true })

    let settled = false
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true
        try { child.kill() } catch { /* ignore */ }
        reject(new Error('图片 OCR 超时（45 秒）'))
      }
    }, 45000)

    let stderr = ''
    child.stderr.on('data', chunk => { stderr += String(chunk) })
    child.on('error', err => {
      if (!settled) {
        settled = true
        clearTimeout(timer)
        reject(err)
      }
    })
    child.on('close', async code => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      try {
        if (!existsSync(outPath)) throw new Error(`OCR 未生成结果文件（退出码 ${code}）${stderr ? ': ' + stderr.slice(0, 200) : ''}`)
        const text = (await readFile(outPath, 'utf8')).replace(/^\uFEFF/, '')
        const parsed = JSON.parse(text)
        if (!parsed.ok) throw new Error(parsed.error || 'OCR 识别失败')
        resolve({ text: String(parsed.text || ''), lines: Array.isArray(parsed.lines) ? parsed.lines.map(String) : [] })
      } catch (err) {
        reject(err)
      }
    })
  })
}

/** 将常见 OCR 字符混淆替换为数字，用于识别股票代码。 */
function normalizeDigitChars(str) {
  return str
    .replace(/[OoQ]/g, '0')
    .replace(/[Il|]/g, '1')
    .replace(/[Ss]/g, '5')
    .replace(/[Bb]/g, '8')
}

/** 纯函数：只从 OCR 文本行提取可能的 6 位代码（含交易所提示），不提取名称。 */
export function extractRawCandidates(lines, fullText) {
  const codeMap = new Map() // code -> exchangeHint ('sh'|'sz'|null)
  const allLines = Array.isArray(lines) && lines.length ? lines : String(fullText || '').split(/\r?\n/)

  for (const rawLine of allLines) {
    const line = String(rawLine || '').trim()
    if (!line) continue
    const norm = normalizeDigitChars(line)

    // 判断该行是否带有明确交易所前缀
    let exchangeHint = null
    if (/(?:\bsh|\bSH|沪|上证|SH\d{6})/.test(line) && !/sz\d/i.test(line)) exchangeHint = 'sh'
    if (/(?:\bsz|\bSZ|深|sz\d{6})/i.test(line)) exchangeHint = exchangeHint === 'sh' ? null : 'sz'

    // 1) 独立的 6 位数字（前后不能紧贴数字或小数点，避免从长串数字/小数里截一段）
    const directMatches = norm.match(/(?<![\d.])\d{6}(?![\d.])/g) || []
    for (const c of directMatches) codeMap.set(c, codeMap.get(c) || exchangeHint)

    // 2) 被空格拆开的代码：相邻两个纯数字 token 位数之和恰好为 6（例如 "1 59855"、"159 855"）
    //    token 含小数点/百分号或中文时不参与拼接；中间隔了非数字词也不会跨词合并。
    const tokens = line.split(/\s+/).filter(Boolean).map(t => {
      const trimmed = /^[+-]?\d+\.\d+$/.test(t) || /%$/.test(t) ? null : t
      return trimmed !== null && /^[0-9OoQIl|SsBb]+$/.test(trimmed) ? normalizeDigitChars(trimmed) : null
    })
    for (let i = 0; i < tokens.length - 1; i++) {
      const a = tokens[i], b = tokens[i + 1]
      if (a && b && a.length >= 1 && b.length >= 1 && a.length < 6 && b.length < 6 && a.length + b.length === 6) {
        const merged = a + b
        codeMap.set(merged, codeMap.get(merged) || exchangeHint)
      }
    }
  }

  return {
    codes: [...codeMap.entries()].map(([code, exchangeHint]) => ({ code, exchangeHint })),
  }
}

export async function recognizeStocksFromPng(imageBuffer, onProgress) {
  const workDir = await mkdtemp(join(tmpdir(), 'sotck-trend-ocr-'))
  const imagePath = join(workDir, 'upload.png')
  const outPath = join(workDir, 'result.json')
  try {
    await writeFile(imagePath, imageBuffer)
    const { text, lines } = await runOcrScript(imagePath, outPath)
    if (onProgress) onProgress('ocr_done', { lines: lines.length })

    const rawCandidates = extractRawCandidates(lines, text)

    // 只校验代码候选（最多 60 个，并发 6），不做任何名称模糊搜索
    const codeSlice = rawCandidates.codes.slice(0, 60)
    const codeResults = await mapWithConcurrency(codeSlice, 6, async ({ code, exchangeHint }) => {
      try { return await resolveExactCode(code, exchangeHint) } catch { return null }
    })

    const found = new Map()
    for (const item of codeResults) {
      if (item && !found.has(item.secid)) {
        found.set(item.secid, { ...item, matchedBy: 'code' })
      }
    }

    return {
      rawText: text,
      lines,
      candidates: [...found.values()],
    }
  } finally {
    await rm(workDir, { recursive: true, force: true }).catch(() => {})
  }
}
