import {
  fetchLiveSnapshot,
  BENCHLEADER_LEADERBOARD_URL,
  BENCHLEADER_METHODOLOGY_URL,
  ARENA_LEADERBOARD_URL,
  ARENA_DATASET_URL,
  REFRESH_SECONDS,
} from './lib/data.js';

export const name = 'ai-model-radar';
export const inject = ['webServer'];

const ROUTE_PREFIX = '/api/ai-model-radar';

function clamp(value, min, max, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

function jsonResponse(status, body, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...extraHeaders,
    },
  });
}

function summarize(capabilities) {
  const uniqueModels = new Set();
  const pricedModels = new Set();
  let rankRows = 0;
  for (const capability of Object.values(capabilities)) {
    rankRows += capability.fetchedCount || capability.rows.length;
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
 * A transient Arena failure should not erase a capability that was already
 * loaded successfully. Keep that view's previous snapshot and tell the Client
 * exactly which views are being retained.
 */
function mergeWithPrevious(fresh, previous) {
  if (!previous || !previous.capabilities) return fresh;
  const unavailable = (fresh.warnings || []).filter((item) => (
    item.code === 'capability_unavailable' && item.capability
    && previous.capabilities[item.capability]
    && !fresh.capabilities[item.capability]
  ));
  if (!unavailable.length) return fresh;
  const retained = new Set(unavailable.map((item) => item.capability));
  const capabilities = { ...fresh.capabilities };
  for (const key of retained) capabilities[key] = previous.capabilities[key];
  const warnings = (fresh.warnings || []).filter((item) => (
    !(item.code === 'capability_unavailable' && retained.has(item.capability))
  ));
  for (const key of retained) warnings.push({ code: 'capability_retained', capability: key });
  return {
    ...fresh,
    capabilities,
    warnings,
    summary: summarize(capabilities),
  };
}

/**
 * Host half: exposes a same-origin read-only endpoint for the Client page.
 * The snapshot lives in memory only; source data is always fetched live on
 * first use and refreshed by TTL or an explicit user refresh.
 */
export function apply(ctx, config = {}) {
  const cacheTtlSeconds = clamp(config.cacheTtlSeconds, 30, 604800, REFRESH_SECONDS);
  const autoRefreshSeconds = clamp(config.autoRefreshSeconds, 30, 604800, REFRESH_SECONDS);
  const cacheTtlMs = cacheTtlSeconds * 1000;

  let cached = null;
  let inflight = null;

  async function snapshot(force) {
    const now = Date.now();

    if (!force && cached && now - cached.storedAt < cacheTtlMs) {
      return {
        ...cached.value,
        refreshSeconds: autoRefreshSeconds,
        cache: { hit: true, ageSeconds: Math.floor((now - cached.storedAt) / 1000) },
      };
    }
    if (inflight) return inflight;

    inflight = (async () => {
      try {
        const fetched = await fetchLiveSnapshot();
        const value = mergeWithPrevious(fetched, cached && cached.value);
        cached = { storedAt: Date.now(), value };
        return {
          ...value,
          refreshSeconds: autoRefreshSeconds,
          cache: { hit: false, ageSeconds: 0 },
        };
      } catch (error) {
        if (cached) {
          return {
            ...cached.value,
            refreshSeconds: autoRefreshSeconds,
            cache: { hit: true, stale: true, ageSeconds: Math.floor((Date.now() - cached.storedAt) / 1000) },
            warnings: [
              ...(cached.value.warnings || []),
              {
                code: 'refresh_failed',
                detail: error instanceof Error ? error.message : String(error),
              },
            ],
          };
        }
        throw error;
      } finally {
        inflight = null;
      }
    })();
    return inflight;
  }

  async function resource(request) {
    let url;
    try {
      url = new URL(request.url, 'http://127.0.0.1');
    } catch {
      return jsonResponse(400, { ok: false, error: { code: 'bad_request' } });
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return jsonResponse(405, { ok: false, error: { code: 'method_not_allowed' } }, { allow: 'GET, HEAD' });
    }

    if (url.pathname === `${ROUTE_PREFIX}/health`) {
      const body = {
        ok: true,
        route: `${ROUTE_PREFIX}/leaderboard`,
        sources: {
          benchleader: BENCHLEADER_LEADERBOARD_URL,
          arenaVideos: ARENA_LEADERBOARD_URL,
        },
      };
      return request.method === 'HEAD' ? new Response(null, { status: 200, headers: { 'cache-control': 'no-store' } }) : jsonResponse(200, body);
    }

    if (url.pathname !== `${ROUTE_PREFIX}/leaderboard`) {
      return jsonResponse(404, { ok: false, error: { code: 'not_found' } });
    }

    const force = url.searchParams.get('refresh') === '1';
    try {
      const value = await snapshot(force);
      return request.method === 'HEAD'
        ? new Response(null, { status: 200, headers: { 'cache-control': 'no-store', 'content-type': 'application/json; charset=utf-8' } })
        : jsonResponse(200, value);
    } catch (error) {
      return jsonResponse(502, {
        ok: false,
        error: {
          code: 'source_unavailable',
          detail: error instanceof Error ? error.message : String(error),
        },
      });
    }
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: ROUTE_PREFIX,
    auth: 'anonymous',
    resource,
  }));

  // Warm the in-memory snapshot so the first sidebar visit usually finds data
  // already loaded. Failures remain visible to the first explicit request.
  void snapshot(false).catch(() => {});
}

export {
  BENCHLEADER_LEADERBOARD_URL,
  BENCHLEADER_METHODOLOGY_URL,
  ARENA_LEADERBOARD_URL,
  ARENA_DATASET_URL,
};
