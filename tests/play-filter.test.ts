import { describe, expect, it } from 'vitest';
import { PLAY_EXPERIMENTS } from '../src/lib/play';
import {
  PLAY_RECENT_KEY,
  PLAY_RECENT_MAX,
  PLAY_RECENT_TTL_MS,
  matchesPlayQuery,
  playSearchText,
  playSearchTokens,
  pushPlayRecent,
  readPlayRecent,
  serializePlayRecent,
} from '../src/lib/play-filter';

const byId = (id: string) => PLAY_EXPERIMENTS.find((p) => p.id === id)!;

describe('/play 한 줄 검색', () => {
  it('검색 글은 제목·한 줄 소개·설명·태그·분류 이름을 소문자로 담는다', () => {
    const text = playSearchText(byId('rare'));
    expect(text).toContain('나만 아는 정답');
    expect(text).toContain('오늘의 랭킹');
    expect(text).toContain('게임·퀴즈');
    expect(text).toBe(text.toLowerCase());
  });

  it('빈 검색어·공백뿐인 검색어는 모두 맞는다', () => {
    expect(matchesPlayQuery('abc', '')).toBe(true);
    expect(matchesPlayQuery('abc', '   ')).toBe(true);
    expect(playSearchTokens('   ')).toEqual([]);
  });

  it('제목·설명·태그 어디에 있어도 맞고, 없는 낱말은 안 맞는다', () => {
    expect(matchesPlayQuery(playSearchText(byId('rare')), '정답')).toBe(true); // 제목
    expect(matchesPlayQuery(playSearchText(byId('rare')), '랭킹')).toBe(true); // 태그·설명
    expect(matchesPlayQuery(playSearchText(byId('mood')), '감정')).toBe(true); // 제목
    expect(matchesPlayQuery(playSearchText(byId('wrapped')), '1080')).toBe(true); // 태그·설명
    expect(matchesPlayQuery(playSearchText(byId('rare')), '없는낱말')).toBe(false);
  });

  it('여러 낱말은 모두 들어 있어야 맞는다(AND)', () => {
    const text = playSearchText(byId('robovac'));
    expect(matchesPlayQuery(text, '랭킹 레벨업')).toBe(true);
    expect(matchesPlayQuery(text, '랭킹 감정')).toBe(false);
    expect(playSearchTokens('  랭킹   레벨업 ')).toEqual(['랭킹', '레벨업']);
  });

  it('분류 이름으로도 찾고, 영문 대소문자는 가리지 않는다', () => {
    expect(matchesPlayQuery(playSearchText(byId('mood')), '기록·유틸')).toBe(true);
    expect(matchesPlayQuery('Hello World', 'hello')).toBe(true);
    expect(matchesPlayQuery('hello world', 'WORLD')).toBe(true);
  });

  it('분류 칩과 함께 걸면 분류가 먼저 좁히고 검색이 그 안에서 다시 좁힌다', () => {
    const quiz = PLAY_EXPERIMENTS.filter((p) => p.category === 'quiz');
    const hits = quiz.filter((p) => matchesPlayQuery(playSearchText(p), '랭킹')).map((p) => p.id);
    expect(hits).toEqual(['rare', 'robovac']);
  });
});

describe('/play 「최근 한 거」 (localStorage)', () => {
  it('맨 앞에 넣고 중복은 하나만, 최대 3개까지 — 입력 배열은 바꾸지 않는다', () => {
    const base = ['rare'];
    expect(pushPlayRecent([], 'rare')).toEqual(['rare']);
    expect(pushPlayRecent(base, 'mood')).toEqual(['mood', 'rare']);
    expect(pushPlayRecent(['mood', 'rare'], 'mood')).toEqual(['mood', 'rare']);
    expect(pushPlayRecent(['a', 'b', 'c'], 'd')).toEqual(['d', 'a', 'b']);
    expect(pushPlayRecent(['a', 'b'], 'c', 2)).toEqual(['c', 'a']);
    expect(pushPlayRecent(['a'], '   ')).toEqual(['a']);
    expect(base).toEqual(['rare']);
  });

  it('직렬화 → 읽기 왕복, 모르는 id·중복은 버린다', () => {
    const now = 1_000_000;
    const raw = serializePlayRecent(['rare', 'mood', 'rare', 'ghost'], now);
    expect(readPlayRecent(raw, ['rare', 'mood'], now + 1_000)).toEqual(['rare', 'mood']);
    expect(serializePlayRecent(['a', 'b', 'c', 'd'], now)).toBe(JSON.stringify({ t: now, ids: ['a', 'b', 'c'] }));
  });

  it('30일이 지나거나 시계가 크게 어긋나면 버린다', () => {
    const now = 1_000_000;
    const raw = serializePlayRecent(['rare'], now);
    expect(readPlayRecent(raw, ['rare'], now + PLAY_RECENT_TTL_MS)).toEqual(['rare']);
    expect(readPlayRecent(raw, ['rare'], now + PLAY_RECENT_TTL_MS + 1)).toEqual([]);
    expect(readPlayRecent(raw, ['rare'], now - 120_000)).toEqual([]);
  });

  it('깨진 값·모양이 틀린 값·빈 값은 빈 목록', () => {
    expect(readPlayRecent(null, ['rare'], 1)).toEqual([]);
    expect(readPlayRecent('', ['rare'], 1)).toEqual([]);
    expect(readPlayRecent('not json', ['rare'], 1)).toEqual([]);
    expect(readPlayRecent('[]', ['rare'], 1)).toEqual([]);
    expect(readPlayRecent(JSON.stringify({ t: 'x', ids: ['rare'] }), ['rare'], 1)).toEqual([]);
    expect(readPlayRecent(JSON.stringify({ t: 1_000, ids: 'rare' }), ['rare'], 1)).toEqual([]);
  });

  it('키와 최대 개수는 이 사이트 전용 상수다', () => {
    expect(PLAY_RECENT_KEY).toBe('dodolab_play_recent_v1');
    expect(PLAY_RECENT_MAX).toBe(3);
  });
});
