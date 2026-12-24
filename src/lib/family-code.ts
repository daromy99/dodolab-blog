// 「우리 가족 암구호」(/play/family-code) 문항·카드 문구와 계산. 전부 브라우저 안에서만 쓴다.
// 이 파일과 페이지에는 네트워크 요청·브라우저 저장소(localStorage 등) 코드를 두지 않는다.

export const FAMILY_CODE_PATH = '/play/family-code';
export const FAMILY_CODE_NAME = '우리 가족 암구호';

export interface QuizOption {
  label: string;
  /** 20 = 안전, 10 = 절반, 0 = 위험. 다섯 문항을 더하면 100점 */
  points: 0 | 10 | 20;
}
export interface QuizQuestion {
  question: string;
  options: QuizOption[];
  /** 만점이 아닐 때 결과에 보여 주는 한 줄 */
  tip: string;
}

export const QUIZ: QuizQuestion[] = [
  {
    question: '엄마 목소리로 "폰이 고장 났어. 이 계좌로 급히 좀 보내 줘"라는 전화가 왔어요.',
    options: [
      { label: '목소리가 맞으니 바로 보낸다', points: 0 },
      { label: '끊고, 저장된 엄마 번호로 다시 건다', points: 20 },
      { label: '통화하면서 이것저것 더 물어본다', points: 10 },
    ],
    tip: '목소리는 흉내 낼 수 있어요. 끊고 저장된 번호로 다시 거는 것이 가장 확실합니다.',
  },
  {
    question: '아이가 우는 소리 뒤에 "사고 합의금이 필요하다"며 전화를 끊지 말라고 해요.',
    options: [
      { label: '일단 끊고 아이나 학교에 직접 확인한다', points: 20 },
      { label: '전화를 끊지 않고 옆 사람에게 확인을 부탁한다', points: 10 },
      { label: '끊으면 큰일 날 것 같아 시키는 대로 한다', points: 0 },
    ],
    tip: '"끊지 마"는 확인을 막으려는 말이에요. 끊어도 괜찮습니다.',
  },
  {
    question: '영상통화에 가족 얼굴이 보이고, 급하게 돈을 부탁해요.',
    options: [
      { label: '얼굴까지 봤으니 믿는다', points: 0 },
      { label: '화면이 어색한지 살펴보고 판단한다', points: 10 },
      { label: '얼굴이 보여도 암구호를 묻는다', points: 20 },
    ],
    tip: '얼굴 영상도 만들어 낼 수 있어요. 눈썰미보다 암구호가 믿을 만합니다.',
  },
  {
    question: '암구호를 물었더니 "급한데 그게 뭐였지? 힌트 좀 줘"라고 해요.',
    options: [
      { label: '힌트만 살짝 알려 준다', points: 10 },
      { label: '알려 주지 않고 끊은 뒤 다시 건다', points: 20 },
      { label: '급하다니 암구호는 넘어간다', points: 0 },
    ],
    tip: '진짜 가족도 잊을 수 있어요. 힌트를 주는 대신 끊고 저장된 번호로 다시 거세요.',
  },
  {
    question: '지금 우리 가족에게는 급할 때 서로를 확인할 방법이 있나요?',
    options: [
      { label: '모두가 아는 암구호나 약속이 있다', points: 20 },
      { label: '이야기는 했는데 정하지는 않았다', points: 10 },
      { label: '아직 없다', points: 0 },
    ],
    tip: '아래에서 힌트를 정하고, 오늘 저녁에 암구호를 말로 나누면 됩니다.',
  },
];

/** 점수(0~100)에 맞는 한 줄 해설 */
export function quizVerdict(score: number): string {
  if (score >= 90) return '가짜 목소리가 와도 침착하게 끊을 수 있는 가족이에요.';
  if (score >= 60) return '감각은 좋아요. 아래 빈틈만 가족과 맞춰 두면 훨씬 든든해집니다.';
  if (score >= 30) return '급한 목소리에 흔들릴 수 있어요. 암구호 하나를 오늘 정해 두세요.';
  return '지금은 다급한 전화에 속기 쉬운 상태예요. 아래 수칙 카드부터 붙여 두세요.';
}

export const CARD_RULES = [
  { title: '멈춘다', detail: '급하다고 할수록 먼저 의심해요.' },
  { title: '암구호를 묻는다', detail: '힌트는 절대 먼저 말해 주지 않아요.' },
  { title: '끊고 다시 건다', detail: '걸려 온 번호 말고, 저장된 번호로 걸어요.' },
  { title: '확인 전에는 아무것도 하지 않는다', detail: '송금, 인증번호, 앱 설치 모두 안 돼요.' },
] as const;

export interface CardInput {
  family: string;
  hint: string;
  phone: string;
}

/** 카드 제목. 호칭이 비면 "우리 가족"으로 둔다. */
export function cardTitle(family: string): string {
  return `${family.trim() || '우리 가족'} 암구호 수칙`;
}

/** 띄어쓰기에서 줄을 바꾸고, 한 단어가 너비를 넘으면 글자 단위로 나눈다. */
export function wrapText(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.trim().split(/\s+/).filter(Boolean)) {
    const joined = line ? `${line} ${word}` : word;
    if (measure(joined) <= maxWidth) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    for (const ch of Array.from(word)) {
      if (line && measure(line + ch) > maxWidth) {
        lines.push(line);
        line = '';
      }
      line += ch;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** 카드 좌표계(A4 비율). 실제 캔버스는 CARD_SCALE 배로 그려 인쇄해도 또렷하다. */
export const CARD_WIDTH = 1240;
export const CARD_HEIGHT = 1754;
export const CARD_SCALE = 1.5;

// 웹폰트(Pretendard 동적 서브셋)는 화면에 나온 글자에 따라 글꼴 조각을 내려받는다.
// 입력한 글자가 외부 요청으로 짐작되지 않도록, 입력칸과 카드에는 기기에 있는 글꼴만 쓴다.
export const LOCAL_FONT = '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "Noto Sans CJK KR", sans-serif';

const INK = '#101a2c';
const MUTED = '#5c6a82';
const NAVY = '#0a1730';
const SPARK = '#ffc93c';
const SPARK_SOFT = '#fff3cf';

/** 수칙 카드 한 장을 그린다. 미리보기·PNG 저장·인쇄가 모두 이 그림을 쓴다. */
export function drawCard(ctx: CanvasRenderingContext2D, input: CardInput): void {
  const left = 70;
  const inner = CARD_WIDTH - left * 2;
  const pad = 50;

  const font = (size: number, weight = 700) => {
    ctx.font = `${weight} ${size}px ${LOCAL_FONT}`;
  };
  const text = (value: string, x: number, y: number, size: number, color: string, weight = 700) => {
    font(size, weight);
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  };
  /** 한 줄에 들어갈 때까지 글자 크기를 줄인다 */
  const fit = (value: string, size: number, maxWidth: number) => {
    font(size);
    return Math.min(size, Math.floor((size * maxWidth) / Math.max(1, ctx.measureText(value).width)));
  };
  const box = (y: number, height: number, fill: string, stroke: string) => {
    ctx.beginPath();
    // roundRect 가 없는 구형 브라우저에서는 각진 상자로 그린다.
    if (typeof ctx.roundRect === 'function') ctx.roundRect(left, y, inner, height, 32);
    else ctx.rect(left, y, inner, height);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 4;
    ctx.stroke();
  };
  /** 비워 둔 칸은 손으로 적을 수 있게 밑줄로 남긴다 */
  const blank = (y: number) => {
    ctx.fillStyle = MUTED;
    ctx.fillRect(left + pad, y, inner - pad * 2, 3);
  };

  ctx.setTransform(CARD_SCALE, 0, 0, CARD_SCALE, 0, 0);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // 제목
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 0, CARD_WIDTH, 290);
  text('가짜 목소리 전화 대비', left, 110, 38, SPARK);
  const title = cardTitle(input.family);
  text(title, left, 215, fit(title, 88, inner), '#ffffff', 800);

  // 힌트
  box(340, 350, SPARK_SOFT, SPARK);
  text('암구호 힌트', left + pad, 408, 38, INK);
  const hintWidth = inner - pad * 2;
  const measure = (s: string) => ctx.measureText(s).width;
  let size = 72;
  let lines: string[] = [];
  for (; size >= 44; size -= 4) {
    font(size, 800);
    lines = wrapText(input.hint, hintWidth, measure);
    if (lines.length <= 2) break;
  }
  size = Math.max(size, 44);
  if (lines.length === 0) blank(565);
  const lineHeight = size * 1.25;
  const firstLine = 520 - ((lines.length - 1) * lineHeight) / 2 + size * 0.35;
  lines.forEach((value, i) => text(value, left + pad, firstLine + i * lineHeight, size, INK, 800));
  text('정답은 적지 말고, 만나서 말로만 나눠요.', left + pad, 658, 34, MUTED, 600);

  // 수칙
  text('급한 전화가 오면 이 순서대로', left, 775, 46, INK, 800);
  CARD_RULES.forEach((rule, i) => {
    const y = 815 + i * 142;
    ctx.beginPath();
    ctx.arc(left + 42, y + 62, 42, 0, Math.PI * 2);
    ctx.fillStyle = NAVY;
    ctx.fill();
    ctx.textAlign = 'center';
    text(String(i + 1), left + 42, y + 78, 46, SPARK, 800);
    ctx.textAlign = 'left';
    text(rule.title, left + 115, y + 54, 46, INK, 800);
    text(rule.detail, left + 115, y + 104, 36, MUTED, 600);
  });

  // 비상 확인 전화
  box(1400, 180, '#ffffff', NAVY);
  text('비상 확인 전화', left + pad, 1458, 36, MUTED);
  const phone = input.phone.trim();
  if (phone) text(phone, left + pad, 1535, fit(phone, 60, hintWidth), INK, 800);
  else blank(1540);

  const urgent = '이미 돈을 보냈다면 바로 112에 전화해 지급정지를 요청하세요.';
  text(urgent, left, 1648, fit(urgent, 40, inner), INK);
  text('dodonext.com/play/family-code', left, 1706, 30, MUTED, 600);
}
