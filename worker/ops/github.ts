// 비공개 본부 저장소를 GitHub API 로 읽고(2분 캐시), 에이전트 제출을 이슈·댓글로 쓴다.
import type { Env, HubConfig, HubData, Issue } from './types';

export const DEFAULT_HUB_REPO = 'daromy99/dodonext-hq';
const CACHE_SECONDS = 120;
const CACHE_ORIGIN = 'https://ops-cache.invalid';

export function hubRepo(env: Env): string {
  const repo = env.HUB_REPO?.trim();
  return repo && /^[\w.-]+\/[\w.-]+$/.test(repo) ? repo : DEFAULT_HUB_REPO;
}

export class HubError extends Error {
  constructor(
    message: string,
    readonly status = 0,
  ) {
    super(message);
  }
}

function headers(env: Env, accept = 'application/vnd.github+json'): Record<string, string> {
  return {
    authorization: `Bearer ${env.GITHUB_TOKEN}`,
    accept,
    'x-github-api-version': '2022-11-28',
    'user-agent': 'dodonext-ops',
  };
}

async function gh(env: Env, fetcher: typeof fetch, path: string, init: RequestInit = {}, accept?: string): Promise<Response> {
  if (!env.GITHUB_TOKEN) throw new HubError('GITHUB_TOKEN 이 설정되지 않았습니다.');
  const res = await fetcher(`https://api.github.com/repos/${hubRepo(env)}${path}`, {
    ...init,
    headers: { ...headers(env, accept), ...(init.body ? { 'content-type': 'application/json' } : {}) },
  });
  if (!res.ok) throw new HubError(`GitHub ${path.split('?')[0]} 응답 ${res.status}`, res.status);
  return res;
}

interface RawIssue {
  number: number;
  title: string;
  html_url: string;
  state: 'open' | 'closed';
  labels: Array<string | { name?: string }>;
  body: string | null;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
  pull_request?: unknown;
  comments?: number;
}

export function toIssue(raw: RawIssue): Issue {
  return {
    number: raw.number,
    title: raw.title,
    url: raw.html_url,
    state: raw.state,
    labels: raw.labels.map((l) => (typeof l === 'string' ? l : (l.name ?? ''))).filter(Boolean),
    body: raw.body ?? '',
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
    closedAt: raw.closed_at,
    isPR: Boolean(raw.pull_request),
    comments: raw.comments ?? 0,
  };
}

export function validateConfig(value: unknown): HubConfig {
  const c = value as Partial<HubConfig> | null;
  const lists = ['stages', 'types', 'priorities', 'ideaStages', 'flags', 'agents', 'businesses', 'reviews'] as const;
  if (!c || typeof c !== 'object') throw new HubError('hub.config.json 형식이 올바르지 않습니다.');
  for (const key of lists) if (!Array.isArray(c[key])) throw new HubError(`hub.config.json 에 ${key} 목록이 없습니다.`);
  return c as HubConfig;
}

async function fetchHub(env: Env, fetcher: typeof fetch, now: number): Promise<HubData> {
  const raw = 'application/vnd.github.raw+json';
  const [configRes, handbookRes, closedRes] = await Promise.all([
    gh(env, fetcher, '/contents/hub.config.json', {}, raw),
    gh(env, fetcher, '/contents/AGENTS.md', {}, raw).catch(() => null),
    gh(env, fetcher, '/issues?state=closed&sort=updated&direction=desc&per_page=40'),
  ]);
  const config = validateConfig(JSON.parse(await configRes.text()));
  const open: Issue[] = [];
  for (let page = 1; page <= 3; page++) {
    const res = await gh(env, fetcher, `/issues?state=open&sort=updated&direction=desc&per_page=100&page=${page}`);
    const rows = (await res.json()) as RawIssue[];
    open.push(...rows.map(toIssue));
    if (rows.length < 100) break;
  }
  return {
    repo: hubRepo(env),
    config,
    open,
    recentClosed: ((await closedRes.json()) as RawIssue[]).map(toIssue),
    handbook: handbookRes ? await handbookRes.text() : '',
    fetchedAt: new Date(now).toISOString(),
  };
}

function cacheStore(): Cache | null {
  const c = (globalThis as unknown as { caches?: { default?: Cache } }).caches;
  return c?.default ?? null;
}

function cacheKey(env: Env, name: string): Request {
  return new Request(`${CACHE_ORIGIN}/${encodeURIComponent(hubRepo(env))}/${name}`);
}

/** 2분 캐시를 거쳐 본부 데이터를 읽는다. fresh 면 캐시를 건너뛴다. */
export async function loadHub(env: Env, opts: { fetcher?: typeof fetch; fresh?: boolean; now?: number } = {}): Promise<HubData> {
  const fetcher = opts.fetcher ?? fetch;
  const store = cacheStore();
  const key = cacheKey(env, 'hub');
  if (store && !opts.fresh) {
    const hit = await store.match(key);
    if (hit) return (await hit.json()) as HubData;
  }
  const data = await fetchHub(env, fetcher, opts.now ?? Date.now());
  if (store) {
    await store.put(key, new Response(JSON.stringify(data), { headers: { 'cache-control': `max-age=${CACHE_SECONDS}`, 'content-type': 'application/json' } }));
  }
  return data;
}

export async function forgetHub(env: Env): Promise<void> {
  await cacheStore()?.delete(cacheKey(env, 'hub'));
}

export async function createIssue(env: Env, input: { title: string; body: string; labels: string[] }, fetcher: typeof fetch = fetch): Promise<{ number: number; url: string }> {
  const res = await gh(env, fetcher, '/issues', { method: 'POST', body: JSON.stringify(input) });
  const created = (await res.json()) as RawIssue;
  return { number: created.number, url: created.html_url };
}

export async function commentIssue(env: Env, number: number, body: string, addLabels: string[], fetcher: typeof fetch = fetch): Promise<{ url: string }> {
  const res = await gh(env, fetcher, `/issues/${number}/comments`, { method: 'POST', body: JSON.stringify({ body }) });
  const created = (await res.json()) as { html_url: string };
  if (addLabels.length) {
    await gh(env, fetcher, `/issues/${number}/labels`, { method: 'POST', body: JSON.stringify({ labels: addLabels }) }).catch(() => null);
  }
  return { url: created.html_url };
}
