import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  CALL_SCENARIOS,
  FAMILY_CODE_HOOK,
  FAMILY_CODE_META,
  FAMILY_CODE_PATH,
  FAMILY_CODE_PRIVACY,
  PROMISE_TEMPLATES,
  QUIZ,
  RESULT_LEAD,
  SAFETY_RULE,
  cardTitle,
  quizVerdict,
  wrapText,
} from '../src/lib/family-code';
import { PLAY_EXPERIMENTS } from '../src/lib/play';

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const page = read('src/pages/play/family-code.astro');
const lib = read('src/lib/family-code.ts');

describe('우리 가족 암구호 — 1분 안전 점검', () => {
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

  it('얼굴이 보여도 암구호만으로 믿지 않게 안내한다', () => {
    for (const q of QUIZ) {
      for (const o of q.options) expect(o.label, q.question).not.toContain('얼굴이 보여도 암구호를 묻는다');
    }
    const face = QUIZ.find((q) => q.question.includes('영상통화'));
    expect(face).toBeTruthy();
    expect(face!.options.find((o) => o.points === 20)!.label).toContain('끊고');
    expect(face!.tip).toContain('송금 전');
  });

  it('핵심 안전 문장은 암구호를 맞혀도 송금 전 별도 확인을 말한다', () => {
    expect(SAFETY_RULE).toBe('암구호를 맞혀도 송금 전에는 반드시 별도로 확인하세요.');
  });
});

describe('30초 전화 상황 연습', () => {
  it('세 가지 상황이 있고 상황마다 안전한 대응이 하나다', () => {
    expect(CALL_SCENARIOS).toHaveLength(3);
    expect(CALL_SCENARIOS.map((s) => s.title)).toEqual([
      '가족 사칭 긴급 송금 요청',
      '암구호를 기억 못 한다고 얼버무릴 때',
      '영상통화로 얼굴을 보여줄 때',
    ]);
    for (const s of CALL_SCENARIOS) {
      expect(s.options.filter((o) => o.safe), s.title).toHaveLength(1);
      expect(s.options.filter((o) => !o.safe).length, s.title).toBeGreaterThan(0);
      for (const o of s.options) expect(o.feedback.length, o.label).toBeGreaterThan(10);
    }
  });

  it('암구호를 맞혀도 바로 송금하는 답은 안전하지 않다고 가르친다', () => {
    const impostor = CALL_SCENARIOS[0];
    const askOnly = impostor.options.find((o) => o.label.includes('암구호를 묻고'));
    expect(askOnly).toBeTruthy();
    expect(askOnly!.safe).toBe(false);
    expect(askOnly!.feedback).toContain('암구호를 맞혀도 송금 전에는 반드시 별도로 확인');
  });
});

describe('가족에게 약속 요청하기 문구', () => {
  it('자녀→부모 / 부모→가족 / 연인·친구 세 가지이고 안전 문장을 담는다', () => {
    expect(PROMISE_TEMPLATES.map((t) => t.audience)).toEqual(['자녀 → 부모님', '부모 → 가족', '연인·친구']);
    expect(new Set(PROMISE_TEMPLATES.map((t) => t.id)).size).toBe(3);
    for (const t of PROMISE_TEMPLATES) {
      expect(t.label.length).toBeGreaterThan(2);
      expect(t.text).toContain('암구호를 맞혀도 송금 전에는 반드시 별도로 확인');
    }
  });

  it('암구호·힌트·전화번호 입력값을 끼워 넣는 자리가 없다', () => {
    for (const t of PROMISE_TEMPLATES) {
      expect(t.text).not.toMatch(/\$\{|\{\{|%s|hint|phone/i);
      expect(t.text).not.toMatch(/fc-(hint|phone|family)/);
    }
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
  it('예전 주소(/play/family-code)를 그대로 쓰고, 허브의 「우리만의 암구호」 카드는 새 /play/codeword/ 로 연결한다', () => {
    expect(FAMILY_CODE_PATH).toBe('/play/family-code');
    expect(PLAY_EXPERIMENTS.some((p) => p.href === FAMILY_CODE_PATH)).toBe(false);
    expect(PLAY_EXPERIMENTS.find((p) => p.id === 'codeword')?.href).toBe('/play/codeword/');
  });

  it('전송·저장 코드가 없고 입력칸이 주소로 새지 않는다', () => {
    for (const source of [page, lib]) {
      expect(source).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|(local|session)Storage[.[]|indexedDB|document\.cookie/);
    }
    expect(page).not.toMatch(/<form\b/);
  });

  it('첫 화면은 제목·후킹 한 줄·메타·버튼 두 개로 정리돼 있다', () => {
    expect(FAMILY_CODE_HOOK).toBe('엄마, 나야. 돈 좀 보내줘. 이 전화, 어떻게 확인하시겠어요?');
    expect(FAMILY_CODE_META).toBe('약 1분 · 5문항 · 회원가입 없음');
    expect(FAMILY_CODE_PRIVACY).toBe('입력 내용 서버 저장·전송 없음');
    expect(page).toContain('{FAMILY_CODE_HOOK}');
    expect(page).toContain('{FAMILY_CODE_META}');
    expect(page).toContain('{FAMILY_CODE_PRIVACY}');
    expect(page).toMatch(/<a href="#fc-quiz"[^>]*>1분 안전 점검 시작<\/a>/);
    expect(page).toMatch(/<a href="#fc-card"[^>]*>가족 암구호 카드 만들기<\/a>/);
    // 첫 화면 버튼이 가리키는 id 는 페이지에 하나씩만 있다(카드 화면과 캔버스 id 충돌 방지).
    for (const id of ['fc-quiz', 'fc-card', 'fc-promise']) {
      expect(page.match(new RegExp(`id="${id}"`, 'g')), id).toHaveLength(1);
    }
    expect(page).toContain('id="fc-card-canvas"');
    expect(page).toContain("byId<HTMLCanvasElement>('fc-card-canvas')");
  });

  it('점검을 마치면 점수보다 먼저 가족과의 약속을 안내한다', () => {
    expect(RESULT_LEAD).toBe('테스트를 마쳤어요! 오늘 저녁 가족과 1분만 약속해 보세요.');
    expect(page).toContain('{RESULT_LEAD}');
    expect(page.indexOf('{RESULT_LEAD}')).toBeLessThan(page.indexOf('id="fc-score"'));
    expect(page).toContain('가족에게 약속 요청하기');
    expect(page).toContain('가족에게 약속 요청하기 ↓');
  });

  it('약속 문구를 공유하거나 복사할 수 있고 실패 안내가 있다', () => {
    expect(page).toContain('PROMISE_TEMPLATES');
    expect(page).toContain('navigator.share');
    expect(page).toContain('navigator.clipboard');
    expect(page).toContain('fc-tpl-');
    expect(page).toContain('카카오톡 대화창에 붙여 넣어 보내세요');
    expect(page).toContain('공유 창을 열지 못해 문구를 복사했어요');
    expect(page).toContain('복사가 되지 않았어요');
  });

  it('30초 전화 상황 연습과 핵심 안전 문장을 보여 준다', () => {
    expect(page).toContain('30초 전화 상황 연습');
    expect(page).toContain('CALL_SCENARIOS');
    expect(page).toContain('{SAFETY_RULE}');
    expect(page).toContain('data-safe');
    expect(page).toContain('data-comment=');
    expect(page).not.toContain('data-feedback={');
    expect(page).toMatch(/data-next hidden/);
    expect(page).toContain('[hidden] {');
    expect(page).toContain('안전해요');
  });

  it('안내 배지·저장하지 않는다는 문구·돌아가는 링크가 있다', () => {
    expect(page).toContain('실제 암구호 원문은 캡처·저장하지 않고 힌트만 적으세요');
    expect(page).toContain('서버로 전송하거나 저장하지 않으며');
    expect(page).toMatch(/<a href="\/play"[^>]*>다른 실험실 놀거리 더 보기 →<\/a>/);
  });

  it('PNG 저장·인쇄와 함께 카드 크게 보기·화면 캡처 안내가 있다', () => {
    expect(page).toContain('toBlob');
    expect(page).toContain('window.print()');
    expect(page).toContain('@media print');
    expect(page).toContain('카드 크게 보기');
    expect(page).toContain('<dialog');
    expect(page).toContain('toDataURL');
    expect(page).toContain('화면 캡처해서 가족에게 보내세요');
  });

  it('송금했다면 지급정지 → 112 신고 순서와 상담 번호를 안내한다', () => {
    expect(page).toContain('금융회사에 지급정지 요청');
    expect(page).toContain('112 신고');
    expect(page.indexOf('금융회사에 지급정지 요청')).toBeLessThan(page.indexOf('112 신고'));
    expect(page).toContain('보이스피싱 상담·신고');
    expect(page).toContain('금융감독원');
    expect(page).toContain('href="tel:1394"');
    expect(page).toContain('href="tel:1332"');
  });

  it('입력칸과 카드에는 기기 글꼴만 쓴다', () => {
    expect(page).toContain('font-family: ${LOCAL_FONT}');
    expect(lib).toContain('LOCAL_FONT');
    expect(lib).not.toMatch(/@import|fonts\.googleapis|jsdelivr/);
  });
});
