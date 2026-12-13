/**
 * Cloudflare Web Analytics (RUM) 게이트 — dodonext.com.
 *
 * 비콘(`static.cloudflareinsights.com/beacon.min.js`)은 우리 방문까지 세면 숫자가 부풀려진다.
 * 그래서 스니펫을 그대로 박지 않고, 이 파일의 인라인 스크립트가 한 번 판단한 뒤 필요할 때만 넣는다.
 *
 * - `?analytics=off` — 이 브라우저를 30일 동안 집계에서 뺀다(만료 시각을 localStorage 에 적는다).
 * - `?analytics=on` — 저장된 제외를 지우고 비콘을 다시 싣는다(제외 기간이 지나기 전에 되돌릴 때).
 * - `navigator.webdriver` 가 true 인 자동화 브라우저(Playwright·Selenium 등)는 저장과 무관하게 늘 빠진다.
 *
 * 판단이 비콘 엘리먼트보다 먼저 도니, 제외된 방문은 비콘을 내려받지도 RUM 으로 아무것도 보내지도 않는다.
 * 이 사이트에는 CSP 가 없고(정적 자산만 올린다) 인라인 스크립트를 막는 헤더도 없어서 CSP 수정은 필요 없다.
 *
 * 토큰은 `PUBLIC_CF_ANALYTICS_TOKEN` 으로만 들어온다. 값이 비면 이 스크립트 자체를 렌더하지 않으므로,
 * 토큰이 없는 빌드(로컬·프리뷰·테스트)는 비콘을 한 번도 부르지 않는다 — 지금까지의 동작 그대로다.
 */

/** 비콘 주소. 바뀌면 여기만 고친다. */
export const ANALYTICS_BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js';

/** `?analytics=off` 로 제외할 때 쓰는 localStorage 키. */
export const ANALYTICS_OPT_OUT_KEY = 'dodolab_analytics_off';

/** 제외 기간(일). 이 기간이 지나면 그 브라우저는 다시 집계된다. */
export const ANALYTICS_OPT_OUT_DAYS = 30;

/**
 * `?analytics=off`·`?analytics=on` 을 처리하고 필요할 때만 비콘을 붙이는 인라인 스크립트.
 * 토큰은 `data-cf-token` 속성으로 넘긴다(`site.ts` 의 값을 BaseLayout 이 심는다).
 *
 * workerd·node 테스트가 이 문자열을 실제로 실행하므로 ES5 로 두고, 비콘을 append 하기 전까지는
 * 부수효과가 없어야 한다.
 */
export const ANALYTICS_GATE_JS = `(function () {
  var el = document.currentScript || document.getElementById('cf-analytics');
  var token = el ? el.getAttribute('data-cf-token') : '';
  if (!token) return;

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

  if (mode === 'off') { keep(); return; }
  if (mode === 'on') { clear(); }

  if (until() || navigator.webdriver === true) return;

  var beacon = document.createElement('script');
  beacon.defer = true;
  beacon.src = '${ANALYTICS_BEACON_SRC}';
  beacon.setAttribute('data-cf-beacon', JSON.stringify({ token: token }));
  (document.head || document.body).appendChild(beacon);
})();`;
