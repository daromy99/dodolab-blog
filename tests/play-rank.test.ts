import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  PLAY_RANK_CACHE_KEY,
  PLAY_RANK_CACHE_TTL_MS,
  PLAY_RANK_TIMEOUT_MS,
  PLAY_RANK_URL,
  parsePlayRankFeed,
  rankPlayIds,
  readPlayRankCache,
  serializePlayRankCache,
} from '../src/lib/play-rank';
import { PLAY_EXPERIMENTS } from '../src/lib/play';

const ORDER = PLAY_EXPERIMENTS.map((p) => p.id);

describe('rankPlayIds — 인기순 자동 정렬', () => {
  it('실측 0건·빈 데이터면 기본 추천 순 그대로다', () => {
    expect(rankPlayIds(ORDER, {})).toEqual(ORDER);
    expect(rankPlayIds(ORDER, null)).toEqual(ORDER);
    expect(rankPlayIds(ORDER, undefined)).toEqual(ORDER);
    expect(rankPlayIds(ORDER, { wrapped: 0, '10s': 0 })).toEqual(ORDER);
    expect(rankPlayIds(ORDER, Object.fromEntries(ORDER.map((id) => [id, 0])))).toEqual(ORDER);
  });

  it('counts 가 큰 id 부터 앞으로 온다', () => {
    const out = rankPlayIds(ORDER, { codeword: 9, mood: 4, wrapped: 12 });
    expect(out).toEqual(['wrapped', 'codeword', 'mood', 'rare', '10s', 'robovac', 'worldcup', 'battle60', 'monster', 'derby']);
  });

  it('오늘의 픽(rare)을 뺀 그리드 9종 기본 순서에서도 같은 규칙으로 정렬한다', () => {
    const grid = PLAY_EXPERIMENTS.filter((p) => !p.featured).map((p) => p.id);
    expect(grid).toHaveLength(9);
    expect(rankPlayIds(grid, {})).toEqual(grid);
    expect(rankPlayIds(grid, { mood: 3 }).slice(0, 2)).toEqual(['mood', 'wrapped']);
  });

  it('동점이면 기본 추천 순이 자리를 가른다(안정 tie-breaker)', () => {
    const out = rankPlayIds(ORDER, { monster: 5, worldcup: 5, '10s': 5 });
    expect(out.slice(0, 3)).toEqual(['10s', 'worldcup', 'monster']);
    expect(out.slice(3)).toEqual(['rare', 'wrapped', 'robovac', 'mood', 'battle60', 'codeword', 'derby']);
  });

  it('0회 항목은 양수 항목 뒤에서 기본 순을 지킨다 — 0끼리 순서가 뒤섞이지 않는다', () => {
    const out = rankPlayIds(ORDER, { battle60: 3, codeword: 1, wrapped: 0, robovac: 0 });
    expect(out).toEqual(['battle60', 'codeword', 'rare', 'wrapped', '10s', 'robovac', 'worldcup', 'mood', 'monster', 'derby']);
  });

  it('음수·NaN·Infinity·문자열·null 은 0회로 본다', () => {
    const weird = {
      wrapped: -3,
      '10s': Number.NaN,
      robovac: Infinity,
      worldcup: '5' as unknown as number,
      mood: null as unknown as number,
    };
    expect(rankPlayIds(ORDER, weird)).toEqual(ORDER);
  });

  it('기본 목록에 없는 id 와 모르는 id 는 무시하고, 입력 배열은 바꾸지 않는다', () => {
    const base = [...ORDER];
    const out = rankPlayIds(base, { ghost: 999, mood: 2, wrapped: 1 });
    expect(out).toHaveLength(10);
    expect(out.slice(0, 2)).toEqual(['mood', 'wrapped']);
    expect(out).not.toContain('ghost');
    expect(base).toEqual(ORDER);
  });

  it('소수 회수는 내려서 센다 — 3.9 와 3 은 둘 다 3회(동점)로 본다', () => {
    expect(rankPlayIds(['a', 'b'], { b: 3.9, a: 3 })).toEqual(['a', 'b']);
    expect(rankPlayIds(['a', 'b'], { b: 4, a: 3.9 })).toEqual(['b', 'a']);
  });

  it('기본 순서가 몇 종이든 같은 규칙으로 정렬한다(순수 함수)', () => {
    expect(rankPlayIds(['x', 'y', 'z'], { z: 2, x: 1 })).toEqual(['z', 'x', 'y']);
  });
});

describe('parsePlayRankFeed — 인기 피드 검증', () => {
  it('빈 counts 플레이스홀더를 받아들이고 순서는 기본 순 그대로다', () => {
    const feed = parsePlayRankFeed({
      source: null,
      updatedAt: null,
      windowDays: null,
      counts: {},
      collect: null,
      note: '사람이 읽는 설명',
    });
    expect(feed).not.toBeNull();
    expect(feed!.counts).toEqual({});
    expect(feed!.collect).toBeNull();
    expect(rankPlayIds(ORDER, feed!.counts)).toEqual(ORDER);
  });

  it('양수 정수 counts 와 메타·collect(같은 출처 경로)를 읽는다', () => {
    const feed = parsePlayRankFeed({
      source: 'hub-clicks',
      updatedAt: '2026-12-26T04:00:00Z',
      windowDays: 7,
      counts: { '10s': 12, wrapped: 3, mood: 0, codeword: -1, monster: 2.7, bogus: '5', 'Bad ID': 3 },
      collect: '/api/play-click',
    });
    expect(feed).toEqual({
      source: 'hub-clicks',
      updatedAt: '2026-12-26T04:00:00Z',
      windowDays: 7,
      counts: { '10s': 12, wrapped: 3, monster: 2 },
      collect: '/api/play-click',
    });
  });

  it('배열·null·문자열·counts 없는 객체는 null(기본 순 유지)', () => {
    expect(parsePlayRankFeed(null)).toBeNull();
    expect(parsePlayRankFeed([])).toBeNull();
    expect(parsePlayRankFeed('{"counts":{}}')).toBeNull();
    expect(parsePlayRankFeed({})).toBeNull();
    expect(parsePlayRankFeed({ counts: [] })).toBeNull();
    expect(parsePlayRankFeed({ counts: '5' })).toBeNull();
    expect(parsePlayRankFeed({ counts: null })).toBeNull();
  });

  it('collect 는 같은 출처 경로만 받는다 — 외부 주소·프로토콜 상대·스크립트는 버린다', () => {
    const base = { counts: {} };
    expect(parsePlayRankFeed({ ...base, collect: 'https://evil.example/c' })!.collect).toBeNull();
    expect(parsePlayRankFeed({ ...base, collect: '//evil.example/c' })!.collect).toBeNull();
    expect(parsePlayRankFeed({ ...base, collect: 'javascript:alert(1)' })!.collect).toBeNull();
    expect(parsePlayRankFeed({ ...base, collect: 'api/play-click' })!.collect).toBeNull();
    expect(parsePlayRankFeed({ ...base, collect: '/api/play-click' })!.collect).toBe('/api/play-click');
    expect(parsePlayRankFeed({ ...base, collect: 42 })!.collect).toBeNull();
  });

  it('windowDays 는 1~90 정수만 읽고 나머지는 null', () => {
    const base = { counts: {} };
    expect(parsePlayRankFeed({ ...base, windowDays: 7 })!.windowDays).toBe(7);
    expect(parsePlayRankFeed({ ...base, windowDays: 0 })!.windowDays).toBeNull();
    expect(parsePlayRankFeed({ ...base, windowDays: 91 })!.windowDays).toBeNull();
    expect(parsePlayRankFeed({ ...base, windowDays: '7' })!.windowDays).toBeNull();
    expect(parsePlayRankFeed({ ...base, windowDays: 7.6 })!.windowDays).toBe(8);
  });
});

describe('인기 피드 캐시 (localStorage)', () => {
  const feed = parsePlayRankFeed({
    source: 'hub-clicks',
    updatedAt: '2026-12-26T04:00:00Z',
    windowDays: 7,
    counts: { '10s': 12, wrapped: 3 },
    collect: '/api/play-click',
  })!;

  it('유효 시간 안에는 저장한 피드를 그대로 돌려준다', () => {
    const raw = serializePlayRankCache(feed, 1_000);
    expect(readPlayRankCache(raw, 1_000 + PLAY_RANK_CACHE_TTL_MS - 1)).toEqual(feed);
    // 캐시에서 읽은 counts 로도 바로 인기순이 된다.
    expect(rankPlayIds(ORDER, readPlayRankCache(raw, 2_000)!.counts).slice(0, 2)).toEqual(['10s', 'wrapped']);
  });

  it('유효 시간이 지나면 버린다', () => {
    const raw = serializePlayRankCache(feed, 1_000);
    expect(readPlayRankCache(raw, 1_000 + PLAY_RANK_CACHE_TTL_MS + 1)).toBeNull();
  });

  it('깨진 문자열·엉뚱한 모양·오래된 시각은 null', () => {
    expect(readPlayRankCache(null, 1_000)).toBeNull();
    expect(readPlayRankCache('not json', 1_000)).toBeNull();
    expect(readPlayRankCache('[]', 1_000)).toBeNull();
    expect(readPlayRankCache(JSON.stringify({ t: 'x', feed }), 1_000)).toBeNull();
    expect(readPlayRankCache(JSON.stringify({ t: 1_000, feed: { nope: true } }), 1_000)).toBeNull();
    expect(readPlayRankCache(JSON.stringify({ t: 1_000, feed }), 1_000 - 120_000)).toBeNull();
  });
});

describe('인기 피드 상수', () => {
  it('같은 출처 /play/rank.json 이고 public 에 플레이스홀더가 있다', () => {
    expect(PLAY_RANK_URL).toBe('/play/rank.json');
    expect(existsSync(join(process.cwd(), 'public', PLAY_RANK_URL))).toBe(true);
  });

  it('타임아웃은 짧게(2초 이내), 캐시 키는 이 사이트 전용 이름', () => {
    expect(PLAY_RANK_TIMEOUT_MS).toBeGreaterThan(0);
    expect(PLAY_RANK_TIMEOUT_MS).toBeLessThanOrEqual(2000);
    expect(PLAY_RANK_CACHE_KEY).toBe('dodolab_play_rank_v1');
  });
});
