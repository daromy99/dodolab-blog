// /ops (광욱님) 와 /agent/<열쇠> (에이전트) 요청 처리.
import type { Agent, Env, FunnelResult, HubData, TrafficData } from './types';
import { OWNER, clearCookie, isOwner, makeSession, parseKeyMap, sessionCookie, whoHasKey } from './auth';
import { HubError, loadHub } from './github';
import { loadFunnel, loadTraffic } from './analytics';
import { agentMarkdown, agentPage, handbookMarkdown, loginPage, ownerPage, setupPage, submittedPage, type Funnels } from './render';
import { parseSubmission, saveSubmission } from './submit';
import { esc, html, json, notFound, redirect, text } from './util';

export interface Deps {
  fetcher?: typeof fetch;
  now?: number;
}

function setupState(env: Env) {
  return {
    token: Boolean(env.GITHUB_TOKEN),
    keys: Object.keys(parseKeyMap(env.AGENT_KEYS)).length > 0,
    session: Boolean(env.SESSION_SECRET && env.SESSION_SECRET.length >= 16),
    access: Boolean(env.ACCESS_TEAM_DOMAIN && env.ACCESS_AUD),
    traffic: Boolean(env.CF_ACCOUNT_ID && env.CF_ANALYTICS_TOKEN),
  };
}

async function loadAll(env: Env, deps: Deps, fresh = false): Promise<{ data: HubData; traffic: TrafficData; funnels: Funnels }> {
  const data = await loadHub(env, { fetcher: deps.fetcher, fresh, now: deps.now });
  const traffic = await loadTraffic(env, data.config.businesses, { fetcher: deps.fetcher, now: deps.now });
  const entries = await Promise.all(
    data.config.businesses.map(async (b): Promise<[string, FunnelResult]> => [b.id, await loadFunnel(env, b, traffic, deps.fetcher)]),
  );
  return { data, traffic, funnels: Object.fromEntries(entries) };
}

async function readForm(request: Request): Promise<Record<string, unknown>> {
  const type = request.headers.get('content-type') ?? '';
  if (type.includes('application/json')) {
    const body: unknown = await request.json().catch(() => ({}));
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  }
  const form = await request.formData().catch(() => null);
  const out: Record<string, unknown> = {};
  form?.forEach((value, key) => {
    if (typeof value === 'string') out[key] = value;
  });
  return out;
}

function hubFailure(env: Env, err: unknown): Response {
  const problem = err instanceof HubError ? err.message : '본부 저장소를 읽지 못했습니다.';
  return html(setupPage(problem, setupState(env)), 503);
}

/* ---------- 광욱님 ---------- */

export async function handleOps(request: Request, env: Env, deps: Deps = {}): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/ops';

  if (path === '/ops/login') {
    const enabled = setupState(env).session && setupState(env).keys;
    if (request.method === 'POST') {
      const form = await readForm(request);
      const who = enabled ? await whoHasKey(env, String(form.key ?? '')) : null;
      const session = who === OWNER ? await makeSession(env, deps.now) : null;
      if (!session) return html(loginPage('열쇠가 맞지 않아요.', enabled), 401);
      return redirect('/ops', { 'set-cookie': sessionCookie(session) });
    }
    return html(loginPage('', enabled));
  }
  if (path === '/ops/logout') {
    if (request.method !== 'POST') return redirect('/ops');
    return redirect('/ops/login', { 'set-cookie': clearCookie() });
  }

  if (!(await isOwner(env, request, deps.fetcher))) return redirect('/ops/login');

  try {
    const all = await loadAll(env, deps, url.searchParams.get('fresh') === '1');
    if (path === '/ops') return html(ownerPage(all.data, all.traffic, all.funnels));
    const preview = path.match(/^\/ops\/agent\/([a-z0-9-]+)(\.md)?$/);
    const agent = preview ? all.data.config.agents.find((a) => a.id === preview[1]) : undefined;
    if (agent) {
      const view = { ...all, agent, submitPath: null, mdPath: null };
      return preview?.[2] ? text(agentMarkdown(view, url.origin), 200, 'text/markdown') : html(agentPage(view));
    }
    return notFound();
  } catch (err) {
    return hubFailure(env, err);
  }
}

/* ---------- 에이전트 ---------- */

const AGENT_PATH = /^\/agent\/([A-Za-z0-9_-]{24,128})(\.md|\/guide\.md|\/submit)?\/?$/;

export async function handleAgent(request: Request, env: Env, deps: Deps = {}): Promise<Response> {
  const url = new URL(request.url);
  const m = url.pathname.match(AGENT_PATH);
  if (!m) return notFound();
  const [, key, suffix] = m;
  const who = await whoHasKey(env, key);
  // 열쇠가 틀리면 페이지가 있다는 사실도 알리지 않는다.
  if (!who) return notFound();
  if (who === OWNER) return redirect('/ops');
  const [agentId, member = null] = who.split(':', 2) as [string, string | undefined];

  let all: Awaited<ReturnType<typeof loadAll>>;
  try {
    all = await loadAll(env, deps);
  } catch (err) {
    return hubFailure(env, err);
  }
  const agent: Agent | undefined = all.data.config.agents.find((a) => a.id === agentId);
  if (!agent) return notFound();

  const base = `/agent/${key}`;
  const view = { ...all, agent, submitPath: `${base}/submit`, mdPath: `${base}.md` };

  if (suffix === '/guide.md') return text(handbookMarkdown(all.data), 200, 'text/markdown');
  if (suffix === '.md') return text(agentMarkdown(view, url.origin), 200, 'text/markdown');
  if (suffix === '/submit') {
    if (request.method !== 'POST') return redirect(base);
    const wantsJson = (request.headers.get('content-type') ?? '').includes('application/json');
    const sub = parseSubmission(await readForm(request), all.data);
    if (typeof sub === 'string') {
      return wantsJson ? json({ ok: false, error: sub }, 400) : html(agentPage(view, `<div class="card" style="border-color:var(--bad)">${esc(sub)}</div>`), 400);
    }
    try {
      const saved = await saveSubmission(env, agent, sub, member, deps.fetcher);
      return wantsJson ? json({ ok: true, url: saved.url }) : html(submittedPage(saved.url, base));
    } catch (err) {
      const msg = err instanceof HubError ? err.message : '제출하지 못했어요.';
      return wantsJson ? json({ ok: false, error: msg }, 502) : html(agentPage(view, `<div class="card" style="border-color:var(--bad)">${esc(msg)}</div>`), 502);
    }
  }
  return html(agentPage(view));
}
