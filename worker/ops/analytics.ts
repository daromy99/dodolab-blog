// 호기별 트래픽(Cloudflare Web Analytics, 무료)과 퍼널.
// - 트래픽: Account Analytics 읽기 토큰 하나로 모든 사이트의 최근 14일 페이지뷰·방문을 한 번에 읽는다(10분 캐시).
// - 퍼널 pages: hub.config.json 의 경로 단계별 7일 페이지뷰로 계산한다.
// - 퍼널 endpoint: 각 제품이 내놓는 집계 JSON(개인정보 없이 숫자만)을 Bearer 비밀값으로 읽는다.
// 설정이 없거나 실패하면 "데이터 없음"과 이유를 돌려주고 페이지는 계속 그린다.
import type { Business, Env, FunnelResult, HostTraffic, TrafficData } from './types';
import { kstDate } from './util';

const TRAFFIC_CACHE_SECONDS = 600;

export const TRAFFIC_QUERY = `query OpsTraffic($account: string!, $since: Date!, $week: Date!, $until: Date!, $hosts: [string!]) {
  viewer {
    accounts(filter: { accountTag: $account }) {
      byDay: rumPageloadEventsAdaptiveGroups(limit: 2000, filter: { date_geq: $since, date_leq: $until, requestHost_in: $hosts }, orderBy: [date_ASC]) {
        count
        sum { visits }
        dimensions { date requestHost }
      }
      byPath: rumPageloadEventsAdaptiveGroups(limit: 5000, filter: { date_geq: $week, date_leq: $until, requestHost_in: $hosts }, orderBy: [count_DESC]) {
        count
        dimensions { date requestHost requestPath }
      }
    }
  }
}`;

export function normalizeHost(host: string): string {
  return host.trim().toLowerCase().replace(/^www\./, '');
}

interface GqlRow {
  count?: number;
  sum?: { visits?: number };
  dimensions?: { date?: string; requestHost?: string; requestPath?: string };
}

/** GraphQL 응답 → 호스트별 14일 일자 배열, 최근 7일·그 전 7일 합계, 최근 7일 경로별 페이지뷰 */
export function shapeTraffic(byDay: GqlRow[], byPath: GqlRow[], hosts: string[], today: string): Record<string, HostTraffic> {
  const days: string[] = [];
  const base = Date.parse(`${today}T00:00:00Z`);
  for (let i = 13; i >= 0; i--) days.push(new Date(base - i * 86400000).toISOString().slice(0, 10));
  const recent = new Set(days.slice(7));
  const out: Record<string, HostTraffic> = {};
  for (const host of hosts) {
    out[host] = { days: days.map((date) => ({ date, views: 0, visits: 0 })), views7: 0, visits7: 0, viewsPrev7: 0, paths: {} };
  }
  for (const row of byDay) {
    const host = normalizeHost(row.dimensions?.requestHost ?? '');
    const point = out[host]?.days.find((d) => d.date === row.dimensions?.date);
    if (!point) continue;
    point.views += row.count ?? 0;
    point.visits += row.sum?.visits ?? 0;
  }
  for (const t of Object.values(out)) {
    for (const d of t.days) {
      if (recent.has(d.date)) {
        t.views7 += d.views;
        t.visits7 += d.visits;
      } else t.viewsPrev7 += d.views;
    }
  }
  for (const row of byPath) {
    const host = normalizeHost(row.dimensions?.requestHost ?? '');
    const path = row.dimensions?.requestPath ?? '';
    if (!out[host] || !path || !recent.has(row.dimensions?.date ?? '')) continue;
    out[host].paths[path] = (out[host].paths[path] ?? 0) + (row.count ?? 0);
  }
  return out;
}

export function trafficHosts(businesses: Business[]): string[] {
  return [...new Set(businesses.map((b) => b.traffic?.host).filter((h): h is string => Boolean(h)).map(normalizeHost))];
}

function cacheStore(): Cache | null {
  return (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default ?? null;
}

export async function loadTraffic(env: Env, businesses: Business[], opts: { fetcher?: typeof fetch; now?: number } = {}): Promise<TrafficData> {
  const now = opts.now ?? Date.now();
  const fetchedAt = new Date(now).toISOString();
  const hosts = trafficHosts(businesses);
  if (!env.CF_ACCOUNT_ID || !env.CF_ANALYTICS_TOKEN) {
    return { ok: false, note: '트래픽 토큰 미설정 (CF_ACCOUNT_ID, CF_ANALYTICS_TOKEN)', hosts: {}, fetchedAt };
  }
  if (hosts.length === 0) return { ok: false, note: '트래픽을 볼 사이트가 설정에 없음', hosts: {}, fetchedAt };

  const store = cacheStore();
  const key = new Request(`https://ops-cache.invalid/traffic/${encodeURIComponent(hosts.join(','))}`);
  if (store) {
    const hit = await store.match(key);
    if (hit) return (await hit.json()) as TrafficData;
  }

  const today = kstDate(now);
  const since = new Date(Date.parse(`${today}T00:00:00Z`) - 13 * 86400000).toISOString().slice(0, 10);
  // 경로는 7일 창으로만 받는다. 14일 범위로 요청하면 Cloudflare adaptive sampling 이 1/10 로 떨어져
  // 주 1~4뷰짜리 작은 경로가 0 으로 반올림되고, 그러면 퍼널 단계가 통째로 사라진다. 스파크라인용 byDay 만 14일.
  const week = new Date(Date.parse(`${today}T00:00:00Z`) - 6 * 86400000).toISOString().slice(0, 10);
  const variants = hosts.flatMap((h) => [h, `www.${h}`]);
  let data: TrafficData;
  try {
    const res = await (opts.fetcher ?? fetch)('https://api.cloudflare.com/client/v4/graphql', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.CF_ANALYTICS_TOKEN}`, 'content-type': 'application/json' },
      body: JSON.stringify({ query: TRAFFIC_QUERY, variables: { account: env.CF_ACCOUNT_ID, since, week, until: today, hosts: variants } }),
    });
    const body = (await res.json()) as {
      data?: { viewer?: { accounts?: Array<{ byDay?: GqlRow[]; byPath?: GqlRow[] }> } };
      errors?: Array<{ message?: string }> | null;
    };
    const account = body.data?.viewer?.accounts?.[0];
    if (!res.ok || body.errors?.length || !account) {
      data = { ok: false, note: `트래픽 조회 실패: ${body.errors?.[0]?.message ?? res.status}`.slice(0, 160), hosts: {}, fetchedAt };
    } else {
      data = { ok: true, hosts: shapeTraffic(account.byDay ?? [], account.byPath ?? [], hosts, today), fetchedAt };
    }
  } catch {
    data = { ok: false, note: '트래픽 조회 실패: 네트워크 오류', hosts: {}, fetchedAt };
  }
  if (store && data.ok) {
    await store.put(key, new Response(JSON.stringify(data), { headers: { 'cache-control': `max-age=${TRAFFIC_CACHE_SECONDS}` } }));
  }
  return data;
}

function rate(steps: { count: number }[], i: number): number | null {
  if (i === 0) return null;
  const prev = steps[i - 1].count;
  return prev > 0 ? Math.round((steps[i].count / prev) * 1000) / 10 : null;
}

/** pages 퍼널: 경로가 정확히 같거나, 끝이 * 면 앞부분이 같은 경로를 더한다 */
export function pagesFunnel(biz: Business, traffic: TrafficData): FunnelResult {
  const steps = biz.funnel?.steps ?? [];
  const host = biz.traffic?.host ? normalizeHost(biz.traffic.host) : '';
  const t = traffic.hosts[host];
  if (!t) return { ok: false, note: traffic.note ?? '트래픽 데이터 없음', steps: [] };
  const counted = steps.map((s) => {
    const path = s.path ?? '';
    const count = path.endsWith('*')
      ? Object.entries(t.paths).reduce((sum, [p, n]) => (p.startsWith(path.slice(0, -1)) ? sum + n : sum), 0)
      : (t.paths[path] ?? 0);
    return { label: s.label, count };
  });
  return { ok: true, source: '최근 7일 페이지뷰', steps: counted.map((s, i) => ({ ...s, rate: rate(counted, i) })) };
}

/** endpoint 퍼널 응답 형식: { "steps": [{ "label": "가입", "count": 12 }, ...], "range": "최근 7일" } */
export function parseFunnelPayload(value: unknown): FunnelResult {
  const v = value as { steps?: unknown; range?: unknown } | null;
  if (!v || !Array.isArray(v.steps)) return { ok: false, note: '퍼널 응답 형식이 다름', steps: [] };
  const rows = v.steps
    .slice(0, 12)
    .map((s) => s as { label?: unknown; count?: unknown })
    .filter((s) => typeof s.label === 'string' && typeof s.count === 'number' && Number.isFinite(s.count))
    .map((s) => ({ label: String(s.label).slice(0, 40), count: Math.max(0, Math.round(s.count as number)) }));
  if (rows.length === 0) return { ok: false, note: '퍼널 단계가 비어 있음', steps: [] };
  return {
    ok: true,
    source: typeof v.range === 'string' ? v.range.slice(0, 40) : '제품 집계',
    steps: rows.map((s, i) => ({ ...s, rate: rate(rows, i) })),
  };
}

export async function loadFunnel(env: Env, biz: Business, traffic: TrafficData, fetcher: typeof fetch = fetch): Promise<FunnelResult> {
  const f = biz.funnel;
  if (!f || f.type === 'none') return { ok: false, note: '퍼널 미설정', steps: [] };
  if (f.type === 'pages') return pagesFunnel(biz, traffic);
  const secret = f.secret ? env[f.secret] : undefined;
  if (!f.url || !/^https:\/\//.test(f.url)) return { ok: false, note: '퍼널 주소 미설정', steps: [] };
  if (typeof secret !== 'string' || !secret) return { ok: false, note: `퍼널 비밀값 ${f.secret ?? ''} 미설정`, steps: [] };
  try {
    const res = await fetcher(f.url, { headers: { authorization: `Bearer ${secret}`, accept: 'application/json' } });
    if (!res.ok) return { ok: false, note: `퍼널 응답 ${res.status}`, steps: [] };
    return parseFunnelPayload(await res.json());
  } catch {
    return { ok: false, note: '퍼널 조회 실패', steps: [] };
  }
}

export function deltaPct(now: number, prev: number): number | null {
  if (prev <= 0) return null;
  return Math.round(((now - prev) / prev) * 100);
}
