import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { scan } from '../scripts/content-rules.mjs';
import worker from '../worker/index';
import { checkAccessJwt, checkSession, makeSession, parseKeyMap, resetAccessCache, whoHasKey } from '../worker/ops/auth';
import { bizSummaries, nextActionOf, nextFor } from '../worker/ops/board';
import { loadTraffic, pagesFunnel, parseFunnelPayload, shapeTraffic } from '../worker/ops/analytics';
import { parseSubmission } from '../worker/ops/submit';
import { b64url, sha256Hex } from '../worker/ops/util';
import type { Env, HubConfig, HubData, Issue } from '../worker/ops/types';

const NOW = Date.parse('2026-12-17T15:00:00Z'); // 한국 시간 12/18 00:00

const CONFIG: HubConfig = {
  version: 1,
  stages: [
    { id: 'research', name: '리서치', output: '리서치 이슈' },
    { id: 'backlog', name: '작업리스트' },
    { id: 'decide', name: '판단' },
    { id: 'build', name: '수정', output: 'PR 링크' },
    { id: 'verify', name: '검증' },
    { id: 'deploy', name: '배포' },
  ],
  types: [{ id: 'research', name: '리서치' }],
  priorities: [{ id: 'high', name: '급함' }],
  ideaStages: [
    { id: 'found', name: '발굴' },
    { id: 'go', name: '진행' },
  ],
  flags: [{ id: 'inbox', name: '새로 들어옴' }],
  agents: [
    { id: 'pickle', name: '피클', kind: 'orchestrator', role: '메인', standing: '보드 정리' },
    { id: 'muse', name: '뮤즈', kind: 'worker', role: '트렌드 조사', standing: '트렌드 3가지 제출' },
    { id: 'moduai', name: '모두의AI', kind: 'worker', role: '비교', standing: '교차 확인', members: ['이음큐브'] },
  ],
  businesses: [
    {
      id: 'shop',
      name: '테스트 가게',
      unit: '1호기',
      site: 'https://shop.example.com',
      goal: '문의 10건',
      traffic: { host: 'shop.example.com' },
      funnel: { type: 'pages', steps: [{ label: '방문', path: '/' }, { label: '가이드', path: '/guide/*' }] },
    },
    { id: 'lab', name: '연구', funnel: { type: 'none' } },
  ],
  reviews: [{ id: 'daily', name: '매일 검토', questions: ['무엇이 바뀌었나?'] }],
};

let n = 0;
function issue(labels: string[], extra: Partial<Issue> = {}): Issue {
  n += 1;
  return {
    number: n,
    title: `이슈 ${n}`,
    url: `https://github.com/o/hq/issues/${n}`,
    state: 'open',
    labels,
    body: '',
    createdAt: new Date(NOW - (100 - n) * 3600_000).toISOString(),
    updatedAt: new Date(NOW - (50 - n) * 3600_000).toISOString(),
    closedAt: null,
    isPR: false,
    comments: 0,
    ...extra,
  };
}

function hub(open: Issue[], closed: Issue[] = []): HubData {
  return { repo: 'o/hq', config: CONFIG, open, recentClosed: closed, handbook: '# 안내서', fetchedAt: new Date(NOW).toISOString() };
}

describe('열쇠와 로그인', () => {
  it('열쇠는 해시로만 찾고, 짧거나 모르는 열쇠는 거절한다', async () => {
    const key = 'a'.repeat(32);
    const env = { AGENT_KEYS: JSON.stringify({ [await sha256Hex(key)]: 'muse', nothex: 'x' }) } as unknown as Env;
    expect(await whoHasKey(env, key)).toBe('muse');
    expect(await whoHasKey(env, 'b'.repeat(32))).toBeNull();
    expect(await whoHasKey(env, 'short')).toBeNull();
    expect(await whoHasKey({} as Env, key)).toBeNull();
    expect(parseKeyMap('not json')).toEqual({});
    expect(Object.keys(parseKeyMap(env.AGENT_KEYS))).toHaveLength(1);
  });

  it('세션 쿠키: 서명이 맞고 만료 전일 때만 통과', async () => {
    const env = { SESSION_SECRET: 's'.repeat(32) } as unknown as Env;
    const cookie = (await makeSession(env, NOW)) as string;
    expect(await checkSession(env, cookie, NOW)).toBe(true);
    expect(await checkSession(env, cookie, NOW + 31 * 86400_000)).toBe(false);
    expect(await checkSession(env, cookie.replace(/.$/, (c) => (c === 'A' ? 'B' : 'A')), NOW)).toBe(false);
    expect(await checkSession({ SESSION_SECRET: 'x'.repeat(32) } as unknown as Env, cookie, NOW)).toBe(false);
    expect(await makeSession({} as Env)).toBeNull();
  });

  it('Cloudflare Access 토큰: 서명·AUD·만료를 확인한다', async () => {
    resetAccessCache();
    const pair = (await crypto.subtle.generateKey(
      { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
      true,
      ['sign', 'verify'],
    )) as CryptoKeyPair;
    const jwk = (await crypto.subtle.exportKey('jwk', pair.publicKey)) as JsonWebKey;
    const team = 'team.cloudflareaccess.com';
    const enc = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));
    const sign = async (payload: Record<string, unknown>) => {
      const head = `${enc({ alg: 'RS256', kid: 'k1' })}.${enc(payload)}`;
      const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(head));
      return `${head}.${b64url(sig)}`;
    };
    const fetcher = (async () => new Response(JSON.stringify({ keys: [{ ...jwk, kid: 'k1' }] }))) as unknown as typeof fetch;
    const env = { ACCESS_TEAM_DOMAIN: team, ACCESS_AUD: 'aud1' } as unknown as Env;
    const good = await sign({ aud: ['aud1'], exp: NOW / 1000 + 600, iss: `https://${team}` });
    expect(await checkAccessJwt(env, good, fetcher, NOW)).toBe(true);
    expect(await checkAccessJwt(env, await sign({ aud: ['other'], exp: NOW / 1000 + 600, iss: `https://${team}` }), fetcher, NOW)).toBe(false);
    expect(await checkAccessJwt(env, await sign({ aud: ['aud1'], exp: NOW / 1000 - 1, iss: `https://${team}` }), fetcher, NOW)).toBe(false);
    expect(await checkAccessJwt({} as Env, good, fetcher, NOW)).toBe(false);
  });
});

describe('다음 할 일', () => {
  it('에이전트: 내 라벨 → 우선순위 → 오래된 순, 막힌 일은 빼고, 없으면 기본 일', () => {
    const low = issue(['agent:muse', 'prio:low', 'stage:research']);
    const high = issue(['agent:muse', 'prio:high', 'stage:research']);
    const blocked = issue(['agent:muse', 'prio:high', 'blocked']);
    issue(['agent:pickle']);
    const data = hub([low, high, blocked]);
    const list = nextFor(data, CONFIG.agents[1]);
    expect(list.map((x) => x.issue?.number ?? 'standing')).toEqual([high.number, low.number, 'standing']);
    expect(list[0].output).toBe('리서치 이슈');
    expect(nextFor(hub([]), CONFIG.agents[1])[0]).toMatchObject({ issue: null, nextAction: '트렌드 3가지 제출' });
  });

  it('오케스트레이터: 배정된 일 다음에 inbox, 판단, 검증, 배포 대기', () => {
    const verify = issue(['stage:verify']);
    const inbox = issue(['inbox', 'type:research']);
    const decide = issue(['stage:decide']);
    const owner = issue(['stage:decide', 'needs-owner']);
    const mine = issue(['agent:pickle', 'stage:build']);
    const list = nextFor(hub([verify, inbox, decide, owner, mine]), CONFIG.agents[0], 5);
    expect(list.map((x) => x.issue?.number)).toEqual([mine.number, inbox.number, decide.number, verify.number, undefined]);
  });

  it('이슈 양식의 "다음 행동" 칸을 읽는다', () => {
    expect(nextActionOf(issue([], { body: '### 핵심\n\n내용\n\n### 다음 행동 제안\n\n랜딩 문구 고치기\n둘째 줄' }))).toBe('랜딩 문구 고치기');
    expect(nextActionOf(issue([], { body: '### 다음 행동 한 줄\n\n_No response_' }))).toBeNull();
  });

  it('사업 요약: 상태판, 막힘, 결정 대기, 최근 변경', () => {
    const status = issue(['type:status', 'biz:shop'], { body: '갱신: 2026-12-17\n목표: 문의 10건\n지금: 파일럿 1주차' });
    const block = issue(['biz:shop', 'blocked', 'stage:build']);
    const ask = issue(['biz:shop', 'needs-owner', 'stage:decide']);
    const closed = issue(['biz:shop'], { state: 'closed', updatedAt: new Date(NOW).toISOString() });
    const [shop, lab] = bizSummaries(hub([status, block, ask], [closed]));
    expect(shop.status?.number).toBe(status.number);
    expect(shop.open).toHaveLength(2);
    expect(shop.blocked).toHaveLength(1);
    expect(shop.needsOwner).toHaveLength(1);
    expect(shop.lastChange?.number).toBe(closed.number);
    expect(lab.open).toHaveLength(0);
  });
});

describe('트래픽·퍼널', () => {
  const day = (d: string, host: string, count: number, visits: number) => ({ count, sum: { visits }, dimensions: { date: d, requestHost: host } });

  it('최근 7일과 그 전 7일을 나누고 www 를 합친다', () => {
    const t = shapeTraffic(
      [day('2026-12-18', 'shop.example.com', 10, 4), day('2026-12-18', 'www.shop.example.com', 5, 1), day('2026-12-10', 'shop.example.com', 3, 2), day('2026-12-01', 'shop.example.com', 99, 9)],
      [
        { count: 7, dimensions: { date: '2026-12-17', requestHost: 'shop.example.com', requestPath: '/' } },
        { count: 2, dimensions: { date: '2026-12-17', requestHost: 'shop.example.com', requestPath: '/guide/a' } },
        { count: 1, dimensions: { date: '2026-12-16', requestHost: 'shop.example.com', requestPath: '/guide/b' } },
        { count: 50, dimensions: { date: '2026-12-01', requestHost: 'shop.example.com', requestPath: '/' } },
      ],
      ['shop.example.com'],
      '2026-12-18',
    );
    const s = t['shop.example.com'];
    expect(s.days).toHaveLength(14);
    expect(s.views7).toBe(15);
    expect(s.visits7).toBe(5);
    expect(s.viewsPrev7).toBe(3);
    const funnel = pagesFunnel(CONFIG.businesses[0], { ok: true, hosts: t, fetchedAt: '' });
    expect(funnel.steps).toEqual([
      { label: '방문', count: 7, rate: null },
      { label: '가이드', count: 3, rate: 42.9 },
    ]);
  });

  it('토큰이 없으면 데이터 없음과 이유를 돌려준다', async () => {
    const t = await loadTraffic({} as Env, CONFIG.businesses);
    expect(t.ok).toBe(false);
    expect(t.note).toContain('미설정');
  });

  it('경로 집계는 7일 창($week)으로 요청한다 — 14일로 받으면 샘플링이 거칠어 작은 경로가 0 이 된다', async () => {
    let sent: { query?: string; variables?: Record<string, unknown> } = {};
    const fetcher = (async (_url: string, init: { body?: string }) => {
      sent = JSON.parse(String(init.body));
      return new Response(JSON.stringify({ data: { viewer: { accounts: [{ byDay: [], byPath: [] }] } } }), { status: 200 });
    }) as unknown as typeof fetch;
    const t = await loadTraffic({ CF_ACCOUNT_ID: 'acc', CF_ANALYTICS_TOKEN: 'tok' } as Env, CONFIG.businesses, { fetcher, now: NOW });
    expect(t.ok).toBe(true);
    expect(sent.query).toContain('date_geq: $week');
    expect(sent.variables).toMatchObject({ since: '2026-12-05', week: '2026-12-12', until: '2026-12-18' });
  });

  it('제품 집계 응답은 숫자만 받는다', () => {
    expect(parseFunnelPayload({ steps: [{ label: '가입', count: 10 }, { label: '첫 미션', count: 4 }, { label: 'x', count: 'a' }] }).steps).toEqual([
      { label: '가입', count: 10, rate: null },
      { label: '첫 미션', count: 4, rate: 40 },
    ]);
    expect(parseFunnelPayload({ nope: 1 }).ok).toBe(false);
  });
});

describe('제출 검사', () => {
  it('작업 결과는 열린 이슈 번호가 필요하고, 새 이슈는 제목이 필요하다', () => {
    const open = issue(['agent:muse']);
    const data = hub([open]);
    expect(parseSubmission({ kind: 'result', issue: String(open.number), body: '결론: 됐다. 근거 링크' }, data)).toMatchObject({ kind: 'result', issue: open.number });
    expect(parseSubmission({ kind: 'result', issue: '999', body: '결론: 됐다. 근거 링크' }, data)).toContain('찾지 못했어요');
    expect(parseSubmission({ kind: 'research', body: '결론: 됐다. 근거 링크' }, data)).toContain('제목');
    expect(parseSubmission({ kind: 'hack', body: '결론: 됐다. 근거 링크' }, data)).toContain('kind');
    expect(parseSubmission({ kind: 'idea', title: '새 아이템', biz: 'nope', body: '결론: 됐다. 근거 링크' }, data)).toContain('모르는 사업');
  });
});

/* ---------- 요청 처리 (GitHub·Cloudflare 응답을 흉내 낸다) ---------- */

const AGENT_KEY = 'k'.repeat(30);
const MEMBER_KEY = 'm'.repeat(30);
const OWNER_KEY = 'o'.repeat(30);

async function makeEnv(calls: Array<{ url: string; init?: RequestInit }>, open: Issue[]): Promise<Env & { fetcher: typeof fetch }> {
  const fetcher = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.endsWith('/contents/hub.config.json')) return new Response(JSON.stringify(CONFIG));
    if (url.endsWith('/contents/AGENTS.md')) return new Response('# 안내서 본문');
    if (url.includes('/issues?state=open')) return new Response(JSON.stringify(open.map(raw)));
    if (url.includes('/issues?state=closed')) return new Response('[]');
    if (url.endsWith('/issues') && init?.method === 'POST') return new Response(JSON.stringify({ number: 77, html_url: 'https://github.com/o/hq/issues/77' }));
    if (url.includes('/comments')) return new Response(JSON.stringify({ html_url: 'https://github.com/o/hq/issues/1#c' }));
    if (url.includes('/labels')) return new Response('[]');
    return new Response('nope', { status: 404 });
  }) as unknown as typeof fetch;
  return {
    fetcher,
    ASSETS: { fetch: async () => new Response('static') },
    HUB_REPO: 'o/hq',
    GITHUB_TOKEN: 'test-token',
    SESSION_SECRET: 's'.repeat(32),
    AGENT_KEYS: JSON.stringify({
      [await sha256Hex(AGENT_KEY)]: 'muse',
      [await sha256Hex(MEMBER_KEY)]: 'moduai:이음큐브',
      [await sha256Hex(OWNER_KEY)]: 'owner',
    }),
  } as unknown as Env & { fetcher: typeof fetch };
}

function raw(i: Issue) {
  return {
    number: i.number,
    title: i.title,
    html_url: i.url,
    state: i.state,
    labels: i.labels.map((name) => ({ name })),
    body: i.body,
    created_at: i.createdAt,
    updated_at: i.updatedAt,
    closed_at: i.closedAt,
    comments: 0,
  };
}

describe('요청 처리', async () => {
  const { handleAgent, handleOps } = await import('../worker/ops/router');

  it('공개 페이지는 정적 파일로 그대로 넘긴다', async () => {
    const env = await makeEnv([], []);
    const res = await worker.fetch(new Request('https://dodonext.com/blog'), env, { waitUntil() {} });
    expect(await res.text()).toBe('static');
  });

  it('틀린 열쇠는 404, 페이지가 있다는 것도 알리지 않는다', async () => {
    const env = await makeEnv([], []);
    const res = await handleAgent(new Request(`https://dodonext.com/agent/${'x'.repeat(30)}`), env, { fetcher: env.fetcher });
    expect(res.status).toBe(404);
  });

  it('에이전트 화면: 브리핑·지금 할 일·제출 양식, 검색엔진 차단과 Referer 차단', async () => {
    const mine = issue(['agent:muse', 'biz:shop', 'stage:research', 'prio:high'], { title: '틱톡 트렌드 정리' });
    const status = issue(['type:status', 'biz:shop'], { body: '갱신: 2026-12-17\n지금: 파일럿 1주차' });
    const env = await makeEnv([], [mine, status]);
    const res = await handleAgent(new Request(`https://dodonext.com/agent/${AGENT_KEY}`), env, { fetcher: env.fetcher, now: NOW });
    const body = await res.text();
    expect(res.status).toBe(200);
    expect(res.headers.get('x-robots-tag')).toContain('noindex');
    expect(res.headers.get('referrer-policy')).toBe('no-referrer');
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect(body).toContain('뮤즈 작업 페이지');
    expect(body).toContain('틱톡 트렌드 정리');
    expect(body).toContain('파일럿 1주차');
    expect(body).toContain(`/agent/${AGENT_KEY}/submit`);
    expect(body).not.toContain('<script');
  });

  it('글 버전(.md)은 붙여 넣기 좋은 브리핑과 기준 시각을 준다', async () => {
    const env = await makeEnv([], [issue(['agent:muse', 'biz:shop'], { title: '오늘 할 일' })]);
    const res = await handleAgent(new Request(`https://dodonext.com/agent/${AGENT_KEY}.md`), env, { fetcher: env.fetcher, now: NOW });
    const body = await res.text();
    expect(res.headers.get('content-type')).toContain('text/markdown');
    expect(body).toContain('## 지금 할 일');
    expect(body).toContain('1. #');
    expect(body).toContain('## 현황 브리핑');
    expect(body).toContain('기준:');
    expect(body).toContain('트래픽: 데이터 없음');
    const guide = await handleAgent(new Request(`https://dodonext.com/agent/${AGENT_KEY}/guide.md`), env, { fetcher: env.fetcher });
    expect(await guide.text()).toBe('# 안내서 본문');
  });

  it('제출: 새 리서치는 inbox·담당·사업 라벨을 붙여 이슈로 만든다', async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const env = await makeEnv(calls, []);
    const res = await handleAgent(
      new Request(`https://dodonext.com/agent/${MEMBER_KEY}/submit`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: 'research', biz: 'shop', title: '경쟁 서비스 비교', body: '결론: 차이가 크다. 근거 https://example.com' }),
      }),
      env,
      { fetcher: env.fetcher },
    );
    expect(await res.json()).toEqual({ ok: true, url: 'https://github.com/o/hq/issues/77' });
    const post = calls.find((c) => c.url.endsWith('/issues') && c.init?.method === 'POST');
    const sent = JSON.parse(String(post?.init?.body));
    expect(sent.title).toBe('[리서치] 경쟁 서비스 비교');
    expect(sent.labels).toEqual(['type:research', 'stage:research', 'agent:moduai', 'inbox', 'biz:shop']);
    expect(sent.body).toContain('모두의AI (이음큐브)');
  });

  it('제출: 작업 결과는 그 이슈에 댓글을 달고 inbox 를 붙인다', async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const target = issue(['agent:muse']);
    const env = await makeEnv(calls, [target]);
    const form = new URLSearchParams({ kind: 'result', issue: String(target.number), body: '결론: 끝. 근거 링크 첨부' });
    const res = await handleAgent(
      new Request(`https://dodonext.com/agent/${AGENT_KEY}/submit`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: form }),
      env,
      { fetcher: env.fetcher },
    );
    expect(res.status).toBe(200);
    expect(calls.some((c) => c.url.endsWith(`/issues/${target.number}/comments`))).toBe(true);
    const labels = calls.find((c) => c.url.endsWith(`/issues/${target.number}/labels`));
    expect(JSON.parse(String(labels?.init?.body))).toEqual({ labels: ['inbox'] });
  });

  it('관리자 화면: 로그인 전엔 로그인으로, 열쇠로 로그인하면 쿠키로 들어간다', async () => {
    const env = await makeEnv([], [issue(['needs-owner', 'stage:decide', 'biz:shop'], { title: '가격 정하기' })]);
    const before = await handleOps(new Request('https://dodonext.com/ops'), env, { fetcher: env.fetcher });
    expect(before.status).toBe(303);
    expect(before.headers.get('location')).toBe('/ops/login');

    const wrong = await handleOps(
      new Request('https://dodonext.com/ops/login', { method: 'POST', body: new URLSearchParams({ key: AGENT_KEY }) }),
      env,
      { fetcher: env.fetcher },
    );
    expect(wrong.status).toBe(401);

    const login = await handleOps(
      new Request('https://dodonext.com/ops/login', { method: 'POST', body: new URLSearchParams({ key: OWNER_KEY }) }),
      env,
      { fetcher: env.fetcher },
    );
    const cookie = login.headers.get('set-cookie') ?? '';
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');

    const res = await handleOps(new Request('https://dodonext.com/ops', { headers: { cookie: cookie.split(';')[0] } }), env, { fetcher: env.fetcher, now: NOW });
    const body = await res.text();
    expect(res.status).toBe(200);
    expect(body).toContain('도도넥스트 운영 본부');
    expect(body).toContain('가격 정하기');
    expect(body).toContain('단계 보드');
    expect(body).toContain('새 사업 아이템');
    expect(body).toContain('트래픽');

    const preview = await handleOps(new Request('https://dodonext.com/ops/agent/muse', { headers: { cookie: cookie.split(';')[0] } }), env, { fetcher: env.fetcher });
    expect(await preview.text()).toContain('미리보기 화면');
  });

  it('설정이 비어 있으면 관리자 화면은 열리지 않는다 (fail closed)', async () => {
    const env = { ASSETS: { fetch: async () => new Response('') } } as unknown as Env;
    const res = await handleOps(new Request('https://dodonext.com/ops'), env);
    expect(res.status).toBe(303);
    const login = await handleOps(new Request('https://dodonext.com/ops/login', { method: 'POST', body: new URLSearchParams({ key: OWNER_KEY }) }), env);
    expect(login.status).toBe(401);
  });
});

describe('공개 저장소 안전', () => {
  it('worker 코드에도 공개 금지 규칙(실명·개인정보·비밀키 등)이 걸리지 않는다', () => {
    const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
    for (const file of walk(join(process.cwd(), 'worker'))) {
      expect(scan(readFileSync(file, 'utf8')), file).toEqual([]);
    }
  });

  it('robots.txt 가 운영 화면을 막는다', () => {
    const robots = readFileSync(join(process.cwd(), 'src/pages/robots.txt.ts'), 'utf8');
    expect(robots).toContain('Disallow: /ops');
    expect(robots).toContain('Disallow: /agent/');
  });
});
