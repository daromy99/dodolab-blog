import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ANALYTICS_BLOCKED_STATE,
  ANALYTICS_GATE_JS,
  ANALYTICS_OPT_OUT_DAYS,
  ANALYTICS_OPT_OUT_KEY,
} from '../src/lib/analytics';

const DAY = 24 * 60 * 60 * 1000;

/** dodonext.com 존 자동 주입 비콘(`data-cf-beacon`)의 토큰. HTML에 그대로 실리는 공개 값이다. */
const ZONE_TOKEN = 'e054d281ae2247339b9b05f7b7205df0';

type Win = {
  localStorage?: unknown;
  location: { search: string };
  __cfBeacon?: Record<string, unknown>;
};

type Result = { win: Win; store: Map<string, string> };

/**
 * 인라인 게이트를 실제로 실행한다. 브라우저 없이 `window`·`location`·`navigator` 만 흉내 낸다.
 * 게이트는 `document` 를 건드리지 않아야 하므로, 접근하면 바로 실패하도록 덫을 둔다.
 */
function run(
  search: string,
  opts: { seeded?: string; webdriver?: boolean; storage?: 'ok' | 'throws' } = {},
): Result {
  const store = new Map<string, string>();
  if (opts.seeded !== undefined) store.set(ANALYTICS_OPT_OUT_KEY, opts.seeded);

  const blocked = () => {
    throw new Error('localStorage 접근 불가');
  };
  const localStorage =
    opts.storage === 'throws'
      ? { getItem: blocked, setItem: blocked, removeItem: blocked }
      : {
          getItem: (key: string) => (store.has(key) ? (store.get(key) as string) : null),
          setItem: (key: string, value: string) => void store.set(key, String(value)),
          removeItem: (key: string) => void store.delete(key),
        };

  const win: Win = { localStorage, location: { search } };
  const documentTrap = new Proxy(
    {},
    {
      get() {
        throw new Error('게이트가 document 를 건드렸다 — 비콘 엘리먼트를 따로 만들면 안 된다');
      },
    },
  );
  const navigator = { webdriver: opts.webdriver === true };

  new Function('window', 'document', 'location', 'navigator', ANALYTICS_GATE_JS)(
    win,
    documentTrap,
    win.location,
    navigator,
  );

  return { win, store };
}

/**
 * Cloudflare Web Analytics 비콘(`beacon.min.js` 2024.11.0, 존 자동 주입본)의 시작 판단을 그대로 옮겼다.
 * 비콘은 `window.__cfBeacon.load === 'single'` 이면 곧바로 끝나고, 아니면 `data-cf-beacon` 설정에
 * `window.__cfBeacon` 을 덮어 합친 뒤 토큰이 비면 아무것도 보내지 않는다.
 */
function beaconWouldSend(win: Win): boolean {
  const cfg = win.__cfBeacon;
  if (cfg && cfg.load === 'single') return false;
  const merged: Record<string, unknown> = { load: 'single', token: ZONE_TOKEN, spa: 2, ...(cfg ?? {}) };
  return Boolean(merged.token);
}

describe('analytics 게이트', () => {
  it('일반 방문은 아무것도 하지 않는다 — 존 자동 주입 비콘 하나만 집계한다', () => {
    const { win, store } = run('');
    expect(win.__cfBeacon).toBeUndefined();
    expect(store.size).toBe(0);
    expect(beaconWouldSend(win)).toBe(true);
  });

  it('?analytics=off 는 30일 만료 시각을 적고 이 방문의 비콘을 막는다', () => {
    const before = Date.now();
    const { win, store } = run('?analytics=off');
    expect(beaconWouldSend(win)).toBe(false);
    expect(win.__cfBeacon).toEqual(ANALYTICS_BLOCKED_STATE);

    const until = Number(store.get(ANALYTICS_OPT_OUT_KEY));
    expect(Number.isFinite(until)).toBe(true);
    expect(until).toBeGreaterThanOrEqual(before + ANALYTICS_OPT_OUT_DAYS * DAY - 1_000);
    expect(until).toBeLessThanOrEqual(Date.now() + ANALYTICS_OPT_OUT_DAYS * DAY + 1_000);
  });

  it('제외 기간 안의 다음 방문에도 비콘은 보내지 않는다', () => {
    const until = String(Date.now() + 20 * DAY);
    expect(beaconWouldSend(run('', { seeded: until }).win)).toBe(false);
    expect(beaconWouldSend(run('?page=2', { seeded: until }).win)).toBe(false);
  });

  it('30일이 지나면 다시 집계되고 오래된 값은 지운다', () => {
    const { win, store } = run('', { seeded: String(Date.now() - DAY) });
    expect(beaconWouldSend(win)).toBe(true);
    expect(win.__cfBeacon).toBeUndefined();
    expect(store.has(ANALYTICS_OPT_OUT_KEY)).toBe(false);
  });

  it('?analytics=on 은 제외를 지우고 다시 집계한다', () => {
    const { win, store } = run('?analytics=on', { seeded: String(Date.now() + 29 * DAY) });
    expect(beaconWouldSend(win)).toBe(true);
    expect(win.__cfBeacon).toBeUndefined();
    expect(store.has(ANALYTICS_OPT_OUT_KEY)).toBe(false);
  });

  it('자동화 브라우저(navigator.webdriver)는 저장과 무관하게 늘 빠진다', () => {
    expect(beaconWouldSend(run('', { webdriver: true }).win)).toBe(false);
    expect(beaconWouldSend(run('', { webdriver: true, seeded: String(Date.now() + 29 * DAY) }).win)).toBe(false);
    expect(beaconWouldSend(run('?analytics=on', { webdriver: true }).win)).toBe(false);
  });

  it('localStorage 를 쓸 수 없어도 ?analytics=off 는 이 방문을 막는다', () => {
    expect(beaconWouldSend(run('?analytics=off', { storage: 'throws' }).win)).toBe(false);
    expect(beaconWouldSend(run('', { storage: 'throws' }).win)).toBe(true);
  });

  it('load 검사가 없어져도 빈 토큰이 설정을 덮어 비콘을 막는다', () => {
    const { win } = run('?analytics=off');
    const merged = { load: 'single', token: ZONE_TOKEN, spa: 2, ...win.__cfBeacon };
    expect(merged.token).toBe('');
  });

  it('게이트 문자열은 비콘을 따로 붙이지 않는다 (엘리먼트 생성·추가 없음)', () => {
    expect(ANALYTICS_GATE_JS).not.toContain('createElement');
    expect(ANALYTICS_GATE_JS).not.toContain('appendChild');
    expect(ANALYTICS_GATE_JS).not.toContain('cloudflareinsights');
  });
});

describe('BaseLayout 의 게이트 위치', () => {
  const layout = readFileSync(join(process.cwd(), 'src/layouts/BaseLayout.astro'), 'utf8');
  const head = layout.slice(layout.indexOf('<head>'), layout.indexOf('</head>'));

  it('<head> 안에 토큰 조건 없이 늘 렌더한다 — 존 자동 주입 비콘보다 먼저 실행된다', () => {
    expect(head).toContain('<script is:inline id="cf-analytics" set:html={ANALYTICS_GATE_JS} />');
    expect(layout).not.toContain('CF_ANALYTICS_TOKEN');
    expect(layout).not.toContain('data-cf-token');
  });

  it('본문 끝에 게이트 스크립트를 또 두지 않는다', () => {
    expect(layout.split('id="cf-analytics"').length - 1).toBe(1);
  });
});

describe('public/play 독립 게임 페이지', () => {
  const playDir = join(process.cwd(), 'public/play');
  const pages = readdirSync(playDir)
    .filter((name) => statSync(join(playDir, name)).isDirectory())
    .filter((name) => {
      try {
        return statSync(join(playDir, name, 'index.html')).isFile();
      } catch {
        return false;
      }
    });

  it('게임 페이지가 있다', () => {
    expect(pages.length).toBeGreaterThan(0);
  });

  it.each(pages)('%s/index.html 도 BaseLayout 과 같은 게이트를 <head> 에 둔다', (name) => {
    const html = readFileSync(join(playDir, name, 'index.html'), 'utf8');
    const head = html.slice(html.indexOf('<head>'), html.indexOf('</head>'));
    const m = head.match(/<script id="cf-analytics">([\s\S]*?)<\/script>/);
    expect(m, '게이트 스크립트').not.toBeNull();
    expect(m![1]).toBe(ANALYTICS_GATE_JS);
  });
});
