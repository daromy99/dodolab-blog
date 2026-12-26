/**
 * /play 인기 자동 정렬 — 클라이언트 소터와 인기 피드 형식.
 *
 * /play 는 정적 HTML(Cloudflare Workers assets-only — 서버 스크립트·D1·KV 없음)이라
 * 페이지를 다시 배포하지 않아도 인기순으로 카드가 바뀌려면, 페이지가 켜질 때 인기 피드를 읽어
 * 카드 DOM 순서를 다시 맞춰야 한다. 이 파일이 그 규칙(피드 검증·정렬·캐시)을 담는다.
 *
 * 피드: 같은 출처 `GET /play/rank.json` (public/play/rank.json — 지금은 빈 counts 플레이스홀더)
 *   {
 *     "source": "hub-clicks" | null,      // 집계 출처 이름(표시용, 없으면 null)
 *     "updatedAt": "2026-12-26T04:00:00Z" | null,
 *     "windowDays": 7 | null,             // 며칠 창의 집계인지
 *     "counts": { "wrapped": 12, "10s": 7 },   // 실측 최근 창 클릭·방문 수. 없는 id·0 은 기본 순 유지
 *     "collect": "/api/play-click" | null // 피드가 살아 있을 때만 카드 클릭을 보낼 같은 출처 주소
 *   }
 *
 * 규칙:
 * - 오늘의 픽(히어로) 카드는 고정이고, 순위는 오늘의 픽 아래 그리드 카드에만 매긴다.
 * - counts 가 큰 id 부터. 같거나 0·없음이면 PLAY_EXPERIMENTS 의 기본 추천 순(안정 tie-break).
 * - 실측 0건뿐이거나 피드가 없거나 느리거나(타임아웃) 형식이 틀리면 기본 순 그대로 — 지어낸 숫자 없음.
 * - 페이지는 기본 순으로 먼저 그려지고, 피드가 오면 그때 DOM 순서만 바꾼다(JS 없이도 그대로 보임).
 */

/** 인기 피드 주소 — 같은 출처의 정적 JSON(또는 나중에 같은 경로를 받는 Worker). */
export const PLAY_RANK_URL = '/play/rank.json';

/** 피드 응답을 기다리는 최대 시간. 넘기면 기본 순을 그대로 둔다. */
export const PLAY_RANK_TIMEOUT_MS = 1500;

/** 마지막으로 받은 피드를 브라우저에 기억해 두는 키·유효 시간(다시 열 때 깜빡임을 줄인다). */
export const PLAY_RANK_CACHE_KEY = 'dodolab_play_rank_v1';
export const PLAY_RANK_CACHE_TTL_MS = 10 * 60 * 1000;

export interface PlayRankFeed {
  source: string | null;
  updatedAt: string | null;
  windowDays: number | null;
  /** 1회 이상인 id 만 담는다(0·음수·숫자 아님은 버린다) */
  counts: Record<string, number>;
  /** 같은 출처 경로(`/…`)만 받는다. 없으면 클릭 집계를 보내지 않는다 */
  collect: string | null;
}

function shortString(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!text) return null;
  return text.slice(0, max);
}

function toCount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return 0;
  return Math.floor(value);
}

function sameOriginPath(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  if (!/^\/[A-Za-z0-9_\-/.]{1,80}$/.test(value)) return null;
  if (value.startsWith('//')) return null;
  return value;
}

/**
 * 피드 JSON(파싱된 값)을 검증해 쓸 수 있는 모양으로 바꾼다.
 * 객체·counts 가 없거나 배열이면 null — 이때는 기본 순을 유지한다.
 */
export function parsePlayRankFeed(value: unknown): PlayRankFeed | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const rawCounts = raw.counts;
  if (!rawCounts || typeof rawCounts !== 'object' || Array.isArray(rawCounts)) return null;

  const counts: Record<string, number> = {};
  for (const [id, v] of Object.entries(rawCounts as Record<string, unknown>)) {
    if (!/^[a-z0-9][a-z0-9-]{0,23}$/.test(id)) continue;
    const n = toCount(v);
    if (n > 0) counts[id] = n;
  }

  const days = raw.windowDays;
  const windowDays =
    typeof days === 'number' && Number.isFinite(days) && days >= 1 && days <= 90 ? Math.round(days) : null;

  return {
    source: shortString(raw.source, 40),
    updatedAt: shortString(raw.updatedAt, 40),
    windowDays,
    counts,
    collect: sameOriginPath(raw.collect),
  };
}

/**
 * 기본 추천 순(defaultOrder)을 기준으로 counts 가 큰 id 부터 다시 줄 세운다.
 * - counts 에 없거나 0·음수·숫자가 아닌 id 는 0회로 본다. 양수 회수가 0회보다 앞에 오고,
 *   0끼리(그리고 같은 회수끼리)는 기본 추천 순이 그대로 자리를 가른다.
 *   (모두 0 이면 결과는 defaultOrder 와 정확히 같다 — 0회 데이터로 순서가 섞이지 않는다)
 * - defaultOrder 에 없는 id 는 무시하고, 입력 배열은 바꾸지 않는다.
 */
export function rankPlayIds(
  defaultOrder: readonly string[],
  counts: Readonly<Record<string, number>> | null | undefined,
): string[] {
  const safe = counts ?? {};
  return defaultOrder
    .map((id, index) => ({ id, index, n: toCount(Object.prototype.hasOwnProperty.call(safe, id) ? safe[id] : 0) }))
    .sort((a, b) => b.n - a.n || a.index - b.index)
    .map((item) => item.id);
}

/** 캐시에 적어 둘 문자열 — { t: 저장 시각(ms), feed }. */
export function serializePlayRankCache(feed: PlayRankFeed, now: number): string {
  return JSON.stringify({ t: now, feed });
}

/** 캐시를 읽는다. 유효 시간이 지났거나 형식이 깨졌으면 null. */
export function readPlayRankCache(raw: string | null | undefined, now: number): PlayRankFeed | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const box = parsed as { t?: unknown; feed?: unknown };
  const savedAt = typeof box.t === 'number' && Number.isFinite(box.t) ? box.t : NaN;
  if (!Number.isFinite(savedAt)) return null;
  const age = now - savedAt;
  if (age < -60_000 || age > PLAY_RANK_CACHE_TTL_MS) return null;
  return parsePlayRankFeed(box.feed);
}
