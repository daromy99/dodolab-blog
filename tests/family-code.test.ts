import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FAMILY_CODE_PATH, QUIZ, cardTitle, quizVerdict, wrapText } from '../src/lib/family-code';
import { PLAY_EXPERIMENTS } from '../src/lib/play';

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const page = read('src/pages/play/family-code.astro');
const lib = read('src/lib/family-code.ts');

describe('우리 가족 암구호 — 1분 테스트', () => {
  it('3~5문항이고 문항마다 안전한 답이 하나, 만점은 100점이다', () => {
    expect(QUIZ.length).toBeGreaterThanOrEqual(3);
    expect(QUIZ.length).toBeLessThanOrEqual(5);
    for (const q of QUIZ) {
      expect(q.options.filter((o) => o.points === 20), q.question).toHaveLength(1);
      expect(q.tip.length, q.question).toBeGreaterThan(10);
    }
    expect(QUIZ.length * 20).toBe(100);
  });

  it('점수 구간마다 다른 한 줄 해설이 나온다', () => {
    expect(new Set([0, 30, 60, 90].map(quizVerdict)).size).toBe(4);
    expect(quizVerdict(20)).toBe(quizVerdict(0));
    expect(quizVerdict(100)).toBe(quizVerdict(90));
  });
});

describe('우리 가족 암구호 — 수칙 카드', () => {
  const measure = (s: string) => Array.from(s).length;

  it('호칭이 비면 우리 가족으로 쓴다', () => {
    expect(cardTitle('  ')).toBe('우리 가족 암구호 수칙');
    expect(cardTitle(' 튼튼이네 ')).toBe('튼튼이네 암구호 수칙');
  });

  it('띄어쓰기에서 줄을 바꾸고, 긴 단어는 글자를 잃지 않고 나눈다', () => {
    expect(wrapText('작년 여름 그 음식', 5, measure)).toEqual(['작년 여름', '그 음식']);
    expect(wrapText('가 나다라마바사아', 3, measure)).toEqual(['가', '나다라', '마바사', '아']);
    expect(wrapText('   ', 5, measure)).toEqual([]);
  });
});

describe('/play/family-code 페이지', () => {
  it('허브 카드와 같은 주소를 쓴다', () => {
    expect(PLAY_EXPERIMENTS.some((p) => p.href === FAMILY_CODE_PATH)).toBe(true);
  });

  it('전송·저장 코드가 없고 입력칸이 주소로 새지 않는다', () => {
    for (const source of [page, lib]) {
      expect(source).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|(local|session)Storage[.[]|indexedDB|document\.cookie/);
    }
    expect(page).not.toMatch(/<form\b/);
  });

  it('안내 배지·저장하지 않는다는 문구·돌아가는 링크가 있다', () => {
    expect(page).toContain('실제 암구호 원문은 캡처·저장하지 않고 힌트만 적으세요');
    expect(page).toContain('서버로 전송하거나 저장하지 않으며');
    expect(page).toMatch(/<a href="\/play"[^>]*>다른 실험실 놀거리 더 보기 →<\/a>/);
  });

  it('PNG 저장과 인쇄를 지원한다', () => {
    expect(page).toContain('toBlob');
    expect(page).toContain('window.print()');
    expect(page).toContain('@media print');
  });
});
