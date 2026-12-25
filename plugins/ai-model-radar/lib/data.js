/**
 * Live data assembly for AI Model Radar.
 *
 * Primary source: BenchLeader's public read-only MCP leaderboard
 * (https://www.benchleader.com/mcp), data as of the current day. BenchLeader
 * aggregates independent public benchmarks and publishes its computed Index,
 * category scores, rank and list prices under CC BY 4.0 (computed figures).
 *
 * Video capabilities are not covered by BenchLeader. Those two tabs use the
 * Arena (LMArena) text-to-video / image-to-video leaderboard dataset on
 * Hugging Face (CC BY 4.0), downloaded as small Parquet files and parsed with
 * the vendored MIT-licensed hyparquet reader.
 */

import { parquetReadObjects } from './vendor/hyparquet/index.js';

export const REFRESH_SECONDS = 86400;

export const BENCHLEADER_URL = 'https://www.benchleader.com';
export const BENCHLEADER_LEADERBOARD_URL = 'https://www.benchleader.com/leaderboard';
export const BENCHLEADER_METHODOLOGY_URL = 'https://www.benchleader.com/methodology';
export const BENCHLEADER_MCP_URL = 'https://www.benchleader.com/mcp';
export const ARENA_DATASET = 'lmarena-ai/leaderboard-dataset';
export const ARENA_LEADERBOARD_URL = 'https://arena.ai/leaderboard';
export const ARENA_DATASET_URL = `https://huggingface.co/datasets/${ARENA_DATASET}`;

const ARENA_VIDEO_PARQUET_URLS = {
  text_to_video: `https://huggingface.co/datasets/${ARENA_DATASET}/resolve/refs%2Fconvert%2Fparquet/text_to_video/latest/0000.parquet`,
  image_to_video: `https://huggingface.co/datasets/${ARENA_DATASET}/resolve/refs%2Fconvert%2Fparquet/image_to_video/latest/0000.parquet`,
};

/**
 * BenchLeader category ids are the board filters used by its MCP
 * `get_leaderboard` tool. `null` means the overall BenchLeader Index.
 */
export const CAPABILITIES = [
  { key: 'overall', source: 'benchleader', kind: 'language', category: null },
  { key: 'coding', source: 'benchleader', kind: 'language', category: 'coding' },
  { key: 'agentic', source: 'benchleader', kind: 'language', category: 'agentic' },
  { key: 'reasoning', source: 'benchleader', kind: 'language', category: 'reasoning' },
  { key: 'math', source: 'benchleader', kind: 'language', category: 'math' },
  { key: 'knowledge', source: 'benchleader', kind: 'language', category: 'knowledge' },
  { key: 'instruction', source: 'benchleader', kind: 'language', category: 'instruction' },
  { key: 'multimodal', source: 'benchleader', kind: 'vision', category: 'multimodal' },
  { key: 'long_context', source: 'benchleader', kind: 'language', category: 'long_context' },
  { key: 'text_to_video', source: 'arena', kind: 'video', category: 'overall', table: 'text_to_video' },
  { key: 'image_to_video', source: 'arena', kind: 'video', category: 'overall', table: 'image_to_video' },
];

const CHINESE_DEVELOPERS = new Set([
  '01.ai', 'alibaba', 'alibaba cloud', 'ant group', 'baidu', 'bytedance',
  'china mobile', 'deepseek', 'kuaishou', 'meituan', 'minimax', 'moonshot ai',
  'stepfun', 'tencent', 'xiaomi', 'zhipu ai',
]);

const CHINESE_ORGS = new Set([
  'alibaba', 'alibaba-cloud', 'ant', 'antgroup', 'baichuan', 'baidu', 'bytedance',
  'bytedance-seed', 'deepseek', 'hidream', 'iflytek', 'inclusionai', 'inclusion-ai',
  'internlm', 'kling', 'kuaishou', 'longcat', 'meituan', 'minimax', 'moonshot',
  'openbmb', 'qwen', 'sensetime', 'shanghai-ai-lab', 'shengshu', 'stepfun', 'tencent',
  'tongyi', 'unisound', 'xiaomi', 'zai', 'zhipu', 'zhipuai',
]);

const DEVELOPER_KEYS = {
  anthropic: 'anthropic',
  openai: 'openai',
  google: 'google',
  meta: 'meta',
  'moonshot ai': 'moonshot',
  alibaba: 'alibaba',
  deepseek: 'deepseek',
  minimax: 'minimax',
  'zhipu ai': 'zai',
  spacexsi: 'xai',
  stepfun: 'stepfun',
  'mistral ai': 'mistral',
  tencent: 'tencent',
  'thinking machines': 'thinkingmachines',
  xiaomi: 'xiaomi',
  amazon: 'amazon',
  bytedance: 'bytedance',
  reflection: 'reflection',
  cohere: 'cohere',
  nvidia: 'nvidia',
  inception: 'inception',
  writer: 'writer',
  ibm: 'ibm',
  ai2: 'ai2',
  marin: 'marin',
  microsoft: 'microsoft',
  'ant group': 'ant',
  baidu: 'baidu',
  'china mobile': 'chinamobile',
  meituan: 'meituan',
  '01.ai': '01ai',
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function numberOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function developerKey(developer) {
  const key = String(developer || '').trim().toLowerCase();
  return DEVELOPER_KEYS[key] || key.replace(/[^a-z0-9]+/g, '') || 'unknown';
}

function isChineseDeveloper(developer) {
  return CHINESE_DEVELOPERS.has(String(developer || '').trim().toLowerCase());
}

function isChineseOrg(org) {
  return CHINESE_ORGS.has(String(org || '').trim().toLowerCase());
}

function isOpenLicense(license) {
  if (typeof license !== 'string' || !license.trim()) return false;
  return !/proprietary|closed/i.test(license);
}

async function fetchJson(url, {
  method = 'GET', headers = {}, body, attempts = 2, timeoutMs = 25000, fetchImpl = fetch,
} = {}) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(url, {
        method,
        headers: {
          accept: 'application/json',
          'user-agent': 'DSH-AI-Model-Radar/1.0',
          ...headers,
        },
        body,
        signal: controller.signal,
      });
      if (!response.ok) {
        const error = new Error(`HTTP ${response.status} from ${new URL(url).host}`);
        error.retryable = response.status === 408 || response.status === 429 || response.status >= 500;
        throw error;
      }
      const text = await response.text();
      try {
        return JSON.parse(text);
      } catch {
        // Some Streamable HTTP MCP servers answer with an SSE frame. Handle a
        // single JSON payload inside the last `data:` line as a fallback.
        try {
          const frames = text.split(/\r?\n/).filter((line) => line.startsWith('data:'));
          const last = frames[frames.length - 1];
          if (last) return JSON.parse(last.slice(5).trim());
        } catch {
          // Fall through to the malformed JSON error below.
        }
        const error = new Error(`Malformed JSON from ${new URL(url).host}`);
        error.retryable = true;
        throw error;
      }
    } catch (error) {
      lastError = error.name === 'AbortError'
        ? new Error(`Timed out while fetching ${new URL(url).host}`)
        : error;
      if (attempt >= attempts || lastError.retryable === false) break;
      await sleep(450 * attempt * attempt);
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}

let nextMcpId = 1;

async function callBenchLeaderTool(name, args, fetchImpl) {
  const payload = await fetchJson(BENCHLEADER_MCP_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: nextMcpId++,
      method: 'tools/call',
      params: { name, arguments: args },
    }),
    fetchImpl,
    attempts: 2,
    timeoutMs: 25000,
  });
  if (payload && payload.error) {
    throw new Error(`BenchLeader MCP error: ${payload.error.message || JSON.stringify(payload.error)}`);
  }
  const result = payload && payload.result;
  if (!result) throw new Error('BenchLeader MCP returned no result');
  if (result.isError) {
    const text = Array.isArray(result.content)
      ? result.content.find((item) => item && item.type === 'text')?.text
      : '';
    throw new Error(`BenchLeader MCP error: ${text || 'tool returned isError'}`);
  }
  if (result.structuredContent) return result.structuredContent;
  const text = Array.isArray(result.content)
    ? result.content.find((item) => item && item.type === 'text')?.text
    : '';
  if (!text) throw new Error('BenchLeader MCP returned no structured content');
  return JSON.parse(text);
}

async function fetchBenchLeaderCapability(spec, fetchImpl) {
  const args = { limit: 100, offset: 0 };
  if (spec.category) args.category = spec.category;
  const data = await callBenchLeaderTool('get_leaderboard', args, fetchImpl);
  const rawRows = Array.isArray(data && data.rows) ? data.rows : [];
  const rows = [];
  for (const raw of rawRows) {
    if (!raw || !raw.model) continue;
    const rating = spec.category ? numberOrNull(raw.category_score) : numberOrNull(raw.index);
    if (rating === null) continue;
    const index = numberOrNull(raw.index);
    const indexCi = numberOrNull(raw.index_ci);
    const results = spec.category
      ? (numberOrNull(raw.category_results) ?? numberOrNull(raw.results))
      : numberOrNull(raw.results);
    const priceValue = numberOrNull(raw.blended_usd_per_1m_tokens);
    const open = raw.open_weights === true;
    const developer = String(raw.developer || '').trim();
    rows.push({
      source: 'benchleader',
      category: spec.category || 'overall',
      rank: numberOrNull(raw.rank) ?? rows.length + 1,
      name: raw.model,
      org: developerKey(developer),
      developer,
      license: open ? 'Open weights' : 'Proprietary',
      rating,
      lower: spec.category ? null : (index !== null && indexCi !== null ? index - indexCi : null),
      upper: spec.category ? null : (index !== null && indexCi !== null ? index + indexCi : null),
      index,
      indexCi,
      results,
      votes: null,
      effort: raw.effort || null,
      open,
      chinese: isChineseDeveloper(developer),
      modelId: raw.model_id || raw.configuration_id || null,
      configurationId: raw.configuration_id || null,
      url: raw.url || null,
      price: priceValue !== null && priceValue > 0 ? {
        blended: priceValue,
        input: null,
        output: null,
        currency: 'USD',
        unit: '1M tokens',
        basis: '3:1 input:output blend',
      } : null,
    });
  }
  if (!rows.length) throw new Error(`BenchLeader returned no usable rows for ${spec.key}`);
  rows.sort((a, b) => a.rank - b.rank);
  return {
    key: spec.key,
    kind: spec.kind,
    source: 'benchleader',
    category: spec.category || 'overall',
    publishedAt: data.as_of || null,
    indexVersion: data.index_version ? String(data.index_version) : null,
    totalRanked: numberOrNull(data.total) || rows.length,
    fetchedCount: rows.length,
    rows,
  };
}

async function fetchBuffer(url, { attempts = 2, timeoutMs = 25000, fetchImpl = fetch } = {}) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(url, {
        method: 'GET',
        headers: {
          accept: 'application/octet-stream',
          'user-agent': 'DSH-AI-Model-Radar/1.0',
        },
        signal: controller.signal,
      });
      if (!response.ok) {
        const error = new Error(`HTTP ${response.status} from ${new URL(url).host}`);
        error.retryable = response.status === 408 || response.status === 429 || response.status >= 500;
        throw error;
      }
      const buffer = await response.arrayBuffer();
      const magic = new Uint8Array(buffer, 0, Math.min(4, buffer.byteLength));
      if (magic.length < 4 || magic[0] !== 0x50 || magic[1] !== 0x41 || magic[2] !== 0x52 || magic[3] !== 0x31) {
        const error = new Error(`Response from ${new URL(url).host} was not a Parquet file`);
        error.retryable = true;
        throw error;
      }
      return buffer;
    } catch (error) {
      lastError = error.name === 'AbortError'
        ? new Error(`Timed out while fetching ${new URL(url).host}`)
        : error;
      if (attempt >= attempts || lastError.retryable === false) break;
      await sleep(450 * attempt);
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}

async function fetchArenaVideoCapability(spec, fetchImpl) {
  const buffer = await fetchBuffer(ARENA_VIDEO_PARQUET_URLS[spec.table], { fetchImpl });
  let tableRows;
  try {
    tableRows = await parquetReadObjects({ file: buffer });
  } catch (error) {
    throw new Error(`Could not parse the Arena ${spec.table} Parquet export: ${error.message || error}`);
  }
  const matching = tableRows.filter((row) => (
    row && typeof row.model_name === 'string' && String(row.category ?? 'overall') === spec.category
  ));
  if (!matching.length) throw new Error(`Arena ${spec.table} returned no usable rows`);
  let publishedAt = '';
  for (const raw of matching) {
    const date = String(raw.leaderboard_publish_date || '');
    if (date > publishedAt) publishedAt = date;
  }
  const latest = matching.filter((row) => String(row.leaderboard_publish_date || '') === publishedAt);
  const rows = [];
  for (const raw of latest) {
    const rating = numberOrNull(raw.rating);
    const rank = numberOrNull(raw.rank);
    if (rating === null || rank === null) continue;
    const license = String(raw.license || '');
    const org = String(raw.organization || '');
    const lower = numberOrNull(raw.rating_lower);
    const upper = numberOrNull(raw.rating_upper);
    const votes = numberOrNull(raw.vote_count);
    rows.push({
      source: 'arena',
      category: 'overall',
      rank,
      name: raw.model_name,
      org: org.toLowerCase(),
      developer: org,
      license,
      rating,
      lower,
      upper,
      index: null,
      indexCi: null,
      results: null,
      votes,
      effort: null,
      open: isOpenLicense(license),
      chinese: isChineseOrg(org),
      modelId: null,
      configurationId: null,
      url: ARENA_LEADERBOARD_URL,
      price: null,
    });
  }
  if (!rows.length) throw new Error(`Arena ${spec.table} returned no valid rows`);
  rows.sort((a, b) => a.rank - b.rank);
  rows.length = Math.min(rows.length, 100);
  return {
    key: spec.key,
    kind: spec.kind,
    source: 'arena',
    category: 'overall',
    publishedAt: publishedAt || null,
    indexVersion: null,
    totalRanked: latest.length,
    fetchedCount: rows.length,
    rows,
  };
}

function summarize(capabilities) {
  const uniqueModels = new Set();
  const pricedModels = new Set();
  let rankRows = 0;
  for (const capability of Object.values(capabilities)) {
    rankRows += capability.fetchedCount;
    for (const row of capability.rows) {
      uniqueModels.add(`${row.org}::${row.name}`);
      if (row.modelId) pricedModels.add(row.modelId);
    }
  }
  return {
    capabilities: Object.keys(capabilities).length,
    rankRows,
    uniqueModels: uniqueModels.size,
    pricedModels: pricedModels.size,
  };
}

/**
 * Fetch a fresh snapshot from BenchLeader (all nine language/multimodal
 * capabilities) and Arena (the two video capabilities). Every successful
 * partial result is kept; the host cache merges earlier successful views back
 * in when a source is temporarily unavailable.
 */
export async function fetchLiveSnapshot({ fetchImpl = fetch, now = () => new Date() } = {}) {
  const benchSpecs = CAPABILITIES.filter((spec) => spec.source === 'benchleader');
  const videoSpecs = CAPABILITIES.filter((spec) => spec.source === 'arena');

  const [benchResults, videoResults] = await Promise.all([
    Promise.all(benchSpecs.map(async (spec) => {
      try {
        return { ok: true, value: await fetchBenchLeaderCapability(spec, fetchImpl) };
      } catch (error) {
        return { ok: false, spec, error: error instanceof Error ? error.message : String(error) };
      }
    })),
    Promise.all(videoSpecs.map(async (spec) => {
      try {
        return { ok: true, value: await fetchArenaVideoCapability(spec, fetchImpl) };
      } catch (error) {
        return { ok: false, spec, error: error instanceof Error ? error.message : String(error) };
      }
    })),
  ]);

  const warnings = [];
  const capabilities = {};
  let benchCount = 0;
  let videoCount = 0;
  let benchAsOf = null;
  let benchVersion = null;
  let newestArenaDate = null;
  for (const result of [...benchResults, ...videoResults]) {
    if (result.ok) {
      const capability = result.value;
      capabilities[capability.key] = capability;
      if (capability.source === 'benchleader') {
        benchCount += 1;
        if (capability.publishedAt && (!benchAsOf || capability.publishedAt > benchAsOf)) benchAsOf = capability.publishedAt;
        if (!benchVersion && capability.indexVersion) benchVersion = capability.indexVersion;
      } else {
        videoCount += 1;
        if (capability.publishedAt && (!newestArenaDate || capability.publishedAt > newestArenaDate)) {
          newestArenaDate = capability.publishedAt;
        }
      }
    } else {
      warnings.push({
        code: 'capability_unavailable',
        capability: result.spec.key,
        detail: result.error,
      });
    }
  }
  if (!Object.keys(capabilities).length) {
    throw new Error('Both BenchLeader and Arena video sources failed to respond');
  }

  const generatedAt = now().toISOString();
  return {
    schemaVersion: 2,
    generatedAt,
    refreshSeconds: REFRESH_SECONDS,
    warnings,
    summary: summarize(capabilities),
    sources: {
      benchleader: {
        name: 'BenchLeader',
        url: BENCHLEADER_URL,
        leaderboardUrl: BENCHLEADER_LEADERBOARD_URL,
        methodologyUrl: BENCHLEADER_METHODOLOGY_URL,
        mcpUrl: BENCHLEADER_MCP_URL,
        asOf: benchAsOf,
        indexVersion: benchVersion,
        license: 'CC BY 4.0 (BenchLeader computed figures)',
        available: benchCount > 0,
      },
      arena: {
        name: 'Arena (LMArena) Video Leaderboard Dataset',
        publisher: 'LMArena',
        leaderboardUrl: ARENA_LEADERBOARD_URL,
        datasetUrl: ARENA_DATASET_URL,
        license: 'CC BY 4.0',
        newestPublishDate: newestArenaDate,
        available: videoCount > 0,
      },
    },
    capabilities,
  };
}

/**
 * Pure Pareto helper.
 * Returns nondominated points for "lower cost is better, higher score is better".
 */
export function paretoFrontier(points) {
  const clean = points
    .filter((point) => Number.isFinite(point.cost) && point.cost > 0 && Number.isFinite(point.rating))
    .slice();
  clean.sort((a, b) => a.cost - b.cost || b.rating - a.rating);
  const frontier = [];
  let bestRating = -Infinity;
  for (const point of clean) {
    if (point.rating > bestRating + 1e-9) {
      frontier.push(point);
      bestRating = point.rating;
    }
  }
  return frontier;
}
