/**
 * /play 탐색 UX — 한 줄 검색 + 「최근 한 거」 기록의 순수 함수.
 *
 * /play 는 정적 HTML(서버 스크립트·DB 없음)이라 검색과 최근 기록은 전부 브라우저 안에서 끝낸다.
 * - 검색: 카드마다 data-play-q(제목·한 줄 소개·설명·태그를 소문자로 합친 글)를 심어 두고,
 *   검색어를 공백 단위로 쪼갠 모든 낱말이 다 들어 있으면 맞는 것으로 본다 (분류 칩과 함께 AND).
 * - 최근 한 거: 카드를 누를 때 id 를 localStorage 에 최신순 최대 3개까지 적어 둔다. 서버로 보내지 않는다.
 */
import type { PlayExperiment } from './play';
import { playCategoryLabel } from './play';

/** 「최근 한 거」를 기억해 두는 localStorage 키 — 이 사이트 전용 이름 */
export const PLAY_RECENT_KEY = 'dodolab_play_recent_v1';
/** 「최근 한 거」에 보여 주는 최대 개수 */
export const PLAY_RECENT_MAX = 3;
/** 이보다 오래된 기록은 버린다 (30일) */
export const PLAY_RECENT_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * 카드 하나를 검색할 수 있는 글로 — 제목·이모지·한 줄 소개·설명·태그·분류 이름·배지를 소문자로 합친다.
 * 카드의 data-play-q 값이자 테스트가 그대로 쓰는 함수다.
 */
export function playSearchText(item: PlayExperiment): string {
  return [
    item.name,
    item.emoji,
    item.pitch,
    item.description,
    ...item.tags,
    playCategoryLabel(item.category),
    item.badge ?? '',
  ]
    .join(' ')
    .toLowerCase();
}

/** 검색어를 공백 단위 낱말로 쪼갠다 — 빈 검색어면 빈 배열(모두 맞음). */
export function playSearchTokens(query: string): string[] {
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * 카드 검색 글(searchText)이 검색어(query)에 맞는지.
 * 검색어의 모든 낱말이 들어 있어야 맞고(AND), 빈 검색어는 언제나 맞다.
 */
export function matchesPlayQuery(searchText: string, query: string): boolean {
  const tokens = playSearchTokens(query);
  if (tokens.length === 0) return true;
  const hay = searchText.toLowerCase();
  return tokens.every((token) => hay.includes(token));
}

/** 「최근 한 거」 맨 앞에 id 를 넣는다 — 같은 id 는 하나만, 최신순 max 개까지. 입력 배열은 바꾸지 않는다. */
export function pushPlayRecent(list: readonly string[], id: string, max: number = PLAY_RECENT_MAX): string[] {
  const clean = id.trim();
  if (!clean) return list.slice(0, max);
  return [clean, ...list.filter((item) => item !== clean)].slice(0, max);
}

/** localStorage 에 적어 둘 문자열 — { t: 저장 시각(ms), ids: 최신순 id 목록 }. */
export function serializePlayRecent(ids: readonly string[], now: number): string {
  return JSON.stringify({ t: now, ids: ids.slice(0, PLAY_RECENT_MAX) });
}

/**
 * localStorage 에서 읽은 문자열을 「최근 한 거」 목록으로.
 * - 깨진 JSON·모양이 틀림·오래됨(30일)·시계가 크게 어긋남 → 빈 배열
 * - 지금 목록에 없는 id(실험이 내려갔거나 오타)·중복 → 버린다
 */
export function readPlayRecent(
  raw: string | null | undefined,
  knownIds: readonly string[],
  now: number,
  max: number = PLAY_RECENT_MAX,
): string[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return [];
  const box = parsed as { t?: unknown; ids?: unknown };
  const savedAt = typeof box.t === 'number' && Number.isFinite(box.t) ? box.t : NaN;
  if (!Number.isFinite(savedAt)) return [];
  const age = now - savedAt;
  if (age < -60_000 || age > PLAY_RECENT_TTL_MS) return [];
  if (!Array.isArray(box.ids)) return [];

  const known = new Set(knownIds);
  const out: string[] = [];
  for (const value of box.ids) {
    if (typeof value !== 'string' || !known.has(value) || out.includes(value)) continue;
    out.push(value);
    if (out.length >= max) break;
  }
  return out;
}
