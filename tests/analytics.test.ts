import { describe, expect, it } from 'vitest';
import {
  ANALYTICS_BEACON_SRC,
  ANALYTICS_GATE_JS,
  ANALYTICS_OPT_OUT_DAYS,
  ANALYTICS_OPT_OUT_KEY,
} from '../src/lib/analytics';

const TOKEN = 'test-token-0123456789';
const DAY = 24 * 60 * 60 * 1000;

type Beacon = { src?: string; defer?: boolean; attrs: Record<string, string> };

type Result = { beacons: Beacon[]; store: Map<string, string> };

/**
 * 인라인 게이트를 실제로 실행한다. 브라우저 없이 `window`·`document`·`location`·`navigator` 만 흉내 낸다.
 * `seeded` 는 이미 저장돼 있던 제외 만료 시각, `webdriver` 는 자동화 브라우저 여부다.
 */
function run(search: string, opts: { seeded?: string; webdriver?: boolean; token?: string | null } = {}): Result {
  const store = new Map<string, string>();
  if (opts.seeded !== undefined) store.set(ANALYTICS_OPT_OUT_KEY, opts.seeded);

  const beacons: Beacon[] = [];
  const token = opts.token === undefined ? TOKEN : opts.token;

  const localStorage = {
    getItem: (key: string) => (store.has(key) ? (store.get(key) as string) : null),
    setItem: (key: string, value: string) => void store.set(key, String(value)),
    removeItem: (key: string) => void store.delete(key),
  };

  const document = {
    currentScript: { getAttribute: (name: string) => (name === 'data-cf-token' ? token : null) },
    getElementById: () => null,
    createElement: () => {
      const attrs: Record<string, string> = {};
      return {
        attrs,
        set src(value: string) {
          attrs.src = value;
        },
        set defer(value: boolean) {
          attrs.defer = String(value);
        },
        setAttribute: (name: string, value: string) => {
          attrs[name] = value;
        },
      };
    },
    head: {
      appendChild: (el: { attrs: Record<string, string> }) =>
        void beacons.push({
          src: el.attrs.src,
          defer: el.attrs.defer === 'true',
          attrs: { ...el.attrs },
        }),
    },
    body: null,
  };

  const location = { search };
  const window = { localStorage, location };
  const navigator = { webdriver: opts.webdriver === true };

  new Function('window', 'document', 'location', 'navigator', ANALYTICS_GATE_JS)(
    window,
    document,
    location,
    navigator,
  );

  return { beacons, store };
}

describe('analytics 게이트', () => {
  it('일반 방문에는 비콘을 비동기로 싣는다', () => {
    const { beacons } = run('');
    expect(beacons).toHaveLength(1);
    expect(beacons[0]!.src).toBe(ANALYTICS_BEACON_SRC);
    expect(beacons[0]!.defer).toBe(true);
    expect(beacons[0]!.attrs['data-cf-beacon']).toBe(JSON.stringify({ token: TOKEN }));
  });

  it('?analytics=off 는 30일 만료 시각을 적고 그 방문에는 비콘을 싣지 않는다', () => {
    const before = Date.now();
    const { beacons, store } = run('?analytics=off');
    expect(beacons).toHaveLength(0);

    const until = Number(store.get(ANALYTICS_OPT_OUT_KEY));
    expect(Number.isFinite(until)).toBe(true);
    expect(until).toBeGreaterThanOrEqual(before + ANALYTICS_OPT_OUT_DAYS * DAY - 1_000);
    expect(until).toBeLessThanOrEqual(Date.now() + ANALYTICS_OPT_OUT_DAYS * DAY + 1_000);
  });

  it('제외 기간 안의 다음 방문에도 비콘은 없다', () => {
    const until = String(Date.now() + 20 * DAY);
    expect(run('', { seeded: until }).beacons).toHaveLength(0);
    expect(run('/blog', { seeded: until }).beacons).toHaveLength(0);
  });

  it('30일이 지나면 다시 집계되고 오래된 값은 지운다', () => {
    const { beacons, store } = run('', { seeded: String(Date.now() - DAY) });
    expect(beacons).toHaveLength(1);
    expect(store.has(ANALYTICS_OPT_OUT_KEY)).toBe(false);
  });

  it('?analytics=on 은 제외를 지우고 비콘을 다시 싣는다', () => {
    const { beacons, store } = run('?analytics=on', { seeded: String(Date.now() + 29 * DAY) });
    expect(beacons).toHaveLength(1);
    expect(store.has(ANALYTICS_OPT_OUT_KEY)).toBe(false);
  });

  it('자동화 브라우저(navigator.webdriver)는 저장과 무관하게 늘 빠진다', () => {
    expect(run('', { webdriver: true }).beacons).toHaveLength(0);
    expect(run('', { webdriver: true, seeded: String(Date.now() + 29 * DAY) }).beacons).toHaveLength(0);
  });

  it('토큰이 없으면 아무것도 싣지 않는다', () => {
    const { beacons, store } = run('', { token: null });
    expect(beacons).toHaveLength(0);
    expect(store.size).toBe(0);
    expect(run('?analytics=off', { token: '' }).beacons).toHaveLength(0);
  });
});
