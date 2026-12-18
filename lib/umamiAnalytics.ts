const DEFAULT_UMAMI_WEBSITE_ID = 'e2e1ba95-58c9-46f7-81a4-ba208f521b64';
const UMAMI_CLOUD_API_BASE = 'https://api.umami.is/v1';
const UMAMI_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type AnalyticsRange = '24h' | '7d' | '30d';

export interface UmamiMetricItem {
  label: string;
  count: number;
}

export interface UmamiSummaryPayload {
  ok: true;
  configured: boolean;
  range: AnalyticsRange;
  websiteId: string;
  dashboardUrl: string;
  activeVisitors?: number;
  pageviews?: number;
  visitors?: number;
  visits?: number;
  bounceRatePct?: number;
  avgTimeSeconds?: number;
  topPages?: UmamiMetricItem[];
  topReferrers?: UmamiMetricItem[];
  error?: string;
}

function cleanEnv(val: string | undefined): string {
  return (val ?? '').trim().replace(/^['"]+|['"]+$/g, '').trim();
}

function resolveWebsiteId(): string {
  const fromEnv =
    cleanEnv(process.env.UMAMI_WEBSITE_ID) || cleanEnv(process.env.VITE_UMAMI_WEBSITE_ID);
  return UMAMI_UUID_RE.test(fromEnv) ? fromEnv : DEFAULT_UMAMI_WEBSITE_ID;
}

function readStatNumber(obj: Record<string, unknown>, key: string): number {
  const raw = obj[key];
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (raw && typeof raw === 'object' && 'value' in raw) {
    const val = (raw as { value?: unknown }).value;
    if (typeof val === 'number' && Number.isFinite(val)) return val;
  }
  return 0;
}

function getRangeBounds(range: AnalyticsRange): { startAt: number; endAt: number } {
  const endAt = Date.now();
  const ms =
    range === '24h'
      ? 24 * 60 * 60 * 1000
      : range === '30d'
        ? 30 * 24 * 60 * 60 * 1000
        : 7 * 24 * 60 * 60 * 1000;
  return { startAt: endAt - ms, endAt };
}

async function fetchUmamiJson(url: string, apiKey: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'x-umami-api-key': apiKey,
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Umami API HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export function normalizeAnalyticsRange(raw: unknown): AnalyticsRange {
  if (raw === '24h' || raw === '30d') return raw;
  return '7d';
}

export async function fetchUmamiAdminSummary(
  range: AnalyticsRange = '7d'
): Promise<UmamiSummaryPayload> {
  const websiteId = resolveWebsiteId();
  const dashboardUrl = `https://cloud.umami.is/websites/${encodeURIComponent(websiteId)}`;
  const apiKey = cleanEnv(process.env.UMAMI_API_KEY);

  if (!apiKey) {
    return {
      ok: true,
      configured: false,
      range,
      websiteId,
      dashboardUrl,
    };
  }

  const apiBase = cleanEnv(process.env.UMAMI_API_URL) || UMAMI_CLOUD_API_BASE;
  const cleanBase = apiBase.replace(/\/+$/, '');
  const { startAt, endAt } = getRangeBounds(range);
  const qs = `startAt=${startAt}&endAt=${endAt}`;

  try {
    const [activeRaw, statsRaw, pagesRaw, referrersRaw] = await Promise.all([
      fetchUmamiJson(`${cleanBase}/websites/${websiteId}/active`, apiKey),
      fetchUmamiJson(`${cleanBase}/websites/${websiteId}/stats?${qs}`, apiKey),
      fetchUmamiJson(`${cleanBase}/websites/${websiteId}/metrics?${qs}&type=path&limit=8`, apiKey).catch(
        () => fetchUmamiJson(`${cleanBase}/websites/${websiteId}/metrics?${qs}&type=url&limit=8`, apiKey)
      ),
      fetchUmamiJson(
        `${cleanBase}/websites/${websiteId}/metrics?${qs}&type=referrer&limit=8`,
        apiKey
      ).catch(() => []),
    ]);

    const activeObj = (activeRaw && typeof activeRaw === 'object' ? activeRaw : {}) as Record<
      string,
      unknown
    >;
    const activeVisitors =
      typeof activeObj.visitors === 'number'
        ? activeObj.visitors
        : typeof activeObj.x === 'number'
          ? activeObj.x
          : 0;

    const statsObj = (statsRaw && typeof statsRaw === 'object' ? statsRaw : {}) as Record<
      string,
      unknown
    >;
    const pageviews = readStatNumber(statsObj, 'pageviews');
    const visitors = readStatNumber(statsObj, 'visitors');
    const visits = readStatNumber(statsObj, 'visits') || visitors;
    const bounces = readStatNumber(statsObj, 'bounces');
    const totaltime = readStatNumber(statsObj, 'totaltime');

    const bounceRatePct =
      visits > 0 ? Math.min(100, Math.round((bounces / visits) * 100)) : 0;
    const avgTimeSeconds = visits > 0 ? Math.max(0, Math.round(totaltime / visits)) : 0;

    const mapMetrics = (input: unknown): UmamiMetricItem[] => {
      if (!Array.isArray(input)) return [];
      return input
        .map((row) => {
          const obj = (row && typeof row === 'object' ? row : {}) as Record<string, unknown>;
          const label = typeof obj.x === 'string' && obj.x.trim() ? obj.x.trim() : '(direct)';
          const count = typeof obj.y === 'number' && Number.isFinite(obj.y) ? obj.y : 0;
          return { label, count };
        })
        .filter((item) => item.count > 0)
        .slice(0, 8);
    };

    return {
      ok: true,
      configured: true,
      range,
      websiteId,
      dashboardUrl,
      activeVisitors,
      pageviews,
      visitors,
      visits,
      bounceRatePct,
      avgTimeSeconds,
      topPages: mapMetrics(pagesRaw),
      topReferrers: mapMetrics(referrersRaw),
    };
  } catch (err) {
    return {
      ok: true,
      configured: true,
      range,
      websiteId,
      dashboardUrl,
      error:
        err instanceof Error
          ? err.message
          : 'Unable to fetch Umami Cloud analytics right now.',
    };
  }
}
