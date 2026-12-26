/**
 * Cloudflare Web Analytics (RUM) 게이트 — dodonext.com.
 *
 * dodonext.com 존에서는 Cloudflare Web Analytics 의 자동 주입(Automatic setup)이 HTML 응답 끝에
 * 비콘 스크립트(`static.cloudflareinsights.com/beacon.min.js`, `data-cf-beacon` 속성)를 붙인다.
 * 우리 방문까지 세면 숫자가 부풀려진다. 그래서 이 파일의 인라인 게이트가 비콘보다 먼저(`<head>`) 실행되어
 * 집계에서 뺄 방문인지 한 번 판단한다.
 *
 * - `?analytics=off` — 이 브라우저를 30일 동안 집계에서 뺀다(만료 시각을 localStorage 에 적는다).
 * - `?analytics=on` — 저장된 제외를 지우고 다시 집계한다(제외 기간이 지나기 전에 되돌릴 때).
 * - `navigator.webdriver` 가 true 인 자동화 브라우저(Playwright·Selenium 등)는 저장과 무관하게 늘 빠진다.
 *
 * 비콘은 페이지 코드가 따로 하나 더 넣지 않는다. 존 자동 주입 비콘 하나만 쓰고, 제외할 방문에서만
 * `window.__cfBeacon` 을 미리 채워 비콘이 아무것도 보내지 못하게 막는다.
 * Cloudflare 비콘은 시작하자마자 `window.__cfBeacon.load === 'single'` 이면 그대로 끝나고,
 * 그 검사가 없어지더라도 설정을 합친 뒤 토큰이 비면 아무것도 보내지 않는다.
 *
 * - 두 번째 비콘을 만들지 않으므로 중복 집계가 없다.
 * - 토큰(`PUBLIC_CF_ANALYTICS_TOKEN`) 없이도 동작한다 — 빌드 변수로 토큰을 넘길 필요가 없다.
 * - 제외된 방문도 존이 붙인 비콘 스크립트 자체는 내려받지만(정적 HTML 에 이미 들어 있어 페이지 스크립트가
 *   막을 수 없다) RUM 은 한 건도 보내지 않는다.
 * - 존의 자동 주입을 끄면 이 사이트는 아무것도 집계하지 않는다(코드에 비콘 스크립트가 없다).
 *
 * 이 사이트에는 CSP 가 없고(정적 자산만 올린다) 인라인 스크립트를 막는 헤더도 없어서 CSP 수정은 필요 없다.
 *
 * `public/play/<게임>/index.html` 의 독립 게임 페이지(BaseLayout 미사용)에도 같은 `ANALYTICS_GATE_JS` 본문이
 * `<head>` 에 직접 들어 있다. 이 문자열을 바꾸면 그 파일들도 같이 바꿔야 한다(`tests/analytics.test.ts` 가 검사).
 */

/** `?analytics=off` 로 제외할 때 쓰는 localStorage 키. */
export const ANALYTICS_OPT_OUT_KEY = 'dodolab_analytics_off';

/** 제외 기간(일). 이 기간이 지나면 그 브라우저는 다시 집계된다. */
export const ANALYTICS_OPT_OUT_DAYS = 30;

/**
 * 제외할 방문에서 `window.__cfBeacon` 에 미리 넣는 값.
 * 비콘은 `load === 'single'` 이면 곧바로 끝나고, 아니더라도 이 토큰(`''`)이 합쳐져 아무것도 보내지 않는다.
 */
export const ANALYTICS_BLOCKED_STATE = { load: 'single', token: '' } as const;

/**
 * `?analytics=off`·`?analytics=on` 을 처리하고, 제외할 방문이면 존 자동 주입 비콘을 막는 인라인 스크립트.
 *
 * workerd·node 테스트가 이 문자열을 실제로 실행하므로 ES5 로 두고, `document` 는 건드리지 않는다
 * (비콘 엘리먼트를 만들지도 붙이지도 않는다).
 */
export const ANALYTICS_GATE_JS = `(function () {
  var KEY = '${ANALYTICS_OPT_OUT_KEY}';
  var KEEP = ${ANALYTICS_OPT_OUT_DAYS} * 24 * 60 * 60 * 1000;
  var now = Date.now();

  var store = null;
  try { store = window.localStorage; } catch (err) { store = null; }

  function until() {
    if (!store) return 0;
    var raw = null;
    try { raw = store.getItem(KEY); } catch (err) { return 0; }
    var at = parseInt(raw, 10);
    if (!at) return 0;
    if (at <= now) {
      try { store.removeItem(KEY); } catch (err) {}
      return 0;
    }
    return at;
  }
  function keep() {
    try { if (store) store.setItem(KEY, String(now + KEEP)); } catch (err) {}
  }
  function clear() {
    try { if (store) store.removeItem(KEY); } catch (err) {}
  }

  var mode = '';
  try { mode = new URLSearchParams(window.location.search).get('analytics') || ''; } catch (err) { mode = ''; }

  if (mode === 'off') { keep(); }
  else if (mode === 'on') { clear(); }

  if (mode === 'off' || until() || navigator.webdriver === true) {
    window.__cfBeacon = { load: 'single', token: '' };
  }
})();`;
