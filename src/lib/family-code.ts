// 「우리 가족 암구호」(/play/family-code) 문항·카드 문구와 계산. 전부 브라우저 안에서만 쓴다.
// 이 파일과 페이지에는 네트워크 요청·브라우저 저장소(localStorage 등) 코드를 두지 않는다.

export const FAMILY_CODE_PATH = '/play/family-code';
export const FAMILY_CODE_NAME = '우리 가족 암구호';

/** 첫 화면에 두는 한 줄 후킹 문구 */
export const FAMILY_CODE_HOOK = '엄마, 나야. 돈 좀 보내줘. 이 전화, 어떻게 확인하시겠어요?';
/** 첫 화면 메타 — 소요 시간·문항 수·가입 여부 */
export const FAMILY_CODE_META = '약 1분 · 5문항 · 회원가입 없음';
/** 첫 화면에 함께 보여 주는 개인정보 안내 */
export const FAMILY_CODE_PRIVACY = '입력 내용 서버 저장·전송 없음';

/** 테스트·연습·결과·카드 곳곳에 반복해 보여 주는 핵심 안전 문장 */
export const SAFETY_RULE = '암구호를 맞혀도 송금 전에는 반드시 별도로 확인하세요.';
/** 다섯 문항을 마친 뒤 점수보다 먼저 보여 주는 행동 안내 */
export const RESULT_LEAD = '테스트를 마쳤어요! 오늘 저녁 가족과 1분만 약속해 보세요.';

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
      { label: '얼굴이 보여도 끊고 저장된 번호로 확인한다', points: 20 },
    ],
    tip: '얼굴 영상도 만들어 낼 수 있어요. 끊고 저장된 번호로 확인하고, 암구호를 맞혀도 송금 전에 한 번 더 확인하세요.',
  },
  {
    question: '암구호를 물었더니 "급한데 그게 뭐였지? 힌트 좀 줘"라고 해요.',
    options: [
      { label: '힌트만 살짝 알려 준다', points: 10 },
      { label: '알려 주지 않고 끊은 뒤 다시 건다', points: 20 },
      { label: '급하다니 암구호는 넘어간다', points: 0 },
    ],
    tip: '진짜 가족도 잊을 수 있어요. 힌트를 주는 대신 끊고 저장된 번호로 다시 걸어 직접 물어보세요.',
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
  { title: '암구호를 묻는다', detail: '맞혀도 그것만으로 믿지 않아요.' },
  { title: '끊고 다시 건다', detail: '걸려 온 번호 말고, 저장된 번호로 걸어요.' },
  { title: '송금 전에 따로 확인한다', detail: '인증번호·앱 설치도 따로 확인한 뒤에만 해요.' },
] as const;

/** 결과 아래에서 가족에게 그대로 보내는 약속 요청 문구. 입력값(암구호·힌트·전화번호)을 절대 섞지 않는다. */
export interface PromiseTemplate {
  id: 'child-to-parent' | 'parent-to-family' | 'partner-friend';
  /** 누가 누구에게 보내는지 */
  audience: string;
  /** 공유 버튼에 쓰는 짧은 이름 */
  label: string;
  text: string;
}

export const PROMISE_TEMPLATES: PromiseTemplate[] = [
  {
    id: 'child-to-parent',
    audience: '자녀 → 부모님',
    label: '부모님께 보내기',
    text: [
      '엄마·아빠, 요즘 가짜 목소리로 돈을 보내 달라는 전화가 많대요. 우리도 오늘 저녁 1분만 약속해요.',
      '1) 급하게 돈을 부탁하는 전화가 오면 일단 끊어요.',
      '2) 걸려 온 번호 말고 저장된 번호로 다시 걸어요.',
      '3) 우리만 아는 암구호를 물어요. 암구호는 메시지에 적지 말고 말로만 정해요.',
      '4) 암구호를 맞혀도 송금 전에는 반드시 별도로 확인하기로 해요.',
      '약속 문구는 여기서 만들었어요: https://dodonext.com/play/family-code/',
    ].join('\n'),
  },
  {
    id: 'parent-to-family',
    audience: '부모 → 가족',
    label: '가족에게 보내기',
    text: [
      '우리 가족에게, 요즘 가짜 목소리로 돈을 부탁하는 전화가 많다고 해요. 오늘 저녁 1분만 약속해요.',
      '1) 급한 돈 이야기가 나오면 일단 끊고, 저장된 번호로 다시 걸어 확인해요.',
      '2) 우리만 아는 암구호를 물어요. 힌트는 먼저 말하지 않아요.',
      '3) 암구호를 맞혀도 송금 전에는 반드시 별도로 확인해요.',
      '4) 자녀·손주에게도 이 약속을 꼭 알려 주세요.',
      '암구호는 이 메시지에 적지 말고 말로만 나눠요.',
      '약속 문구는 여기서 만들었어요: https://dodonext.com/play/family-code/',
    ].join('\n'),
  },
  {
    id: 'partner-friend',
    audience: '연인·친구',
    label: '연인·친구에게 보내기',
    text: [
      '우리도 가짜 목소리·메시지로 돈을 보내 달라는 사기가 많다던데, 지금 1분만 약속 하나 정하자.',
      '1) 급하게 돈을 부탁하는 전화나 메시지가 오면 일단 멈추고 끊기',
      '2) 걸려 온 번호 말고, 내가 저장해 둔 번호로 다시 걸어 확인하기',
      '3) 둘만 아는 암구호를 묻기. 암구호는 메시지에 적지 말고 만나서 말로만 정하기',
      '4) 암구호를 맞혀도 송금 전에는 반드시 별도로 확인하기',
      '오늘 1분만 시간 내줄래? 약속 문구는 여기서 만들었어: https://dodonext.com/play/family-code/',
    ].join('\n'),
  },
];

/** 30초 전화 상황 연습 — 짧은 상황 하나를 고르고 바로 피드백을 본다. */
export interface ScenarioOption {
  label: string;
  /** true = 안전한 대응 */
  safe: boolean;
  feedback: string;
}
export interface CallScenario {
  id: string;
  title: string;
  /** 전화 너머에서 들리는 말 */
  call: string;
  options: ScenarioOption[];
}

export const CALL_SCENARIOS: CallScenario[] = [
  {
    id: 'impostor-transfer',
    title: '가족 사칭 긴급 송금 요청',
    call: '“나야, 폰이 고장 나서 새 번호로 걸었어. 지금 당장 이 계좌로 300만 원만 보내 줘.”',
    options: [
      {
        label: '목소리가 가족이니 바로 보낸다',
        safe: false,
        feedback: '목소리는 흉내 낼 수 있어요. 끊고, 저장된 번호로 다시 걸어 직접 확인하세요.',
      },
      {
        label: '암구호를 묻고 맞히면 바로 보낸다',
        safe: false,
        feedback: '암구호를 맞혀도 송금 전에는 반드시 별도로 확인하세요. 끊고 저장된 번호로 다시 걸어 확인해요.',
      },
      {
        label: '끊고, 저장된 번호로 다시 걸어 확인한다',
        safe: true,
        feedback: '가장 안전해요. 걸려 온 번호가 아니라 내가 저장해 둔 번호로 다시 걸어 확인하세요.',
      },
    ],
  },
  {
    id: 'forgot-passcode',
    title: '암구호를 기억 못 한다고 얼버무릴 때',
    call: '“암구호? 아, 그거… 급해서 까먹었어. 힌트만 살짝 주면 생각날 것 같아.”',
    options: [
      {
        label: '힌트만 살짝 알려 준다',
        safe: false,
        feedback: '힌트를 들은 가짜도 다음엔 맞힐 수 있어요. 힌트는 절대 먼저 말하지 마세요.',
      },
      {
        label: '급하다니 암구호는 넘어가고 돈을 보낸다',
        safe: false,
        feedback: '급하다는 말은 확인을 막으려는 신호예요. 끊고 저장된 번호로 다시 걸어 확인하세요.',
      },
      {
        label: '힌트는 주지 않고, 끊은 뒤 저장된 번호로 다시 건다',
        safe: true,
        feedback: '좋아요. 진짜 가족도 잊을 수 있어요. 힌트 대신 끊고 다시 거는 게 가장 안전해요.',
      },
    ],
  },
  {
    id: 'video-call-face',
    title: '영상통화로 얼굴을 보여줄 때',
    call: '영상통화 화면에 가족 얼굴이 그대로 보여요. “얼굴 봤지? 지금 급하니까 빨리 보내 줘.”',
    options: [
      {
        label: '얼굴까지 봤으니 믿고 보낸다',
        safe: false,
        feedback: '얼굴 영상도 만들어 낼 수 있어요. 얼굴만으로는 가족인지 확인할 수 없어요.',
      },
      {
        label: '화면이 어색한지 살펴보고 판단한다',
        safe: false,
        feedback: '눈썰미로 판단하지 마세요. 얼굴이 보여도 끊고 저장된 번호로 다시 걸어 확인해요.',
      },
      {
        label: '얼굴이 보여도 끊고 저장된 번호로 확인한다',
        safe: true,
        feedback: '정확해요. 화면을 끊고 저장된 번호로 다시 걸어, 송금 전에는 반드시 별도로 확인하세요.',
      },
    ],
  },
];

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

  text(SAFETY_RULE, left, 1634, fit(SAFETY_RULE, 36, inner), INK);
  const urgent = '이미 보냈다면 1) 금융회사 지급정지 → 2) 112 신고';
  text(urgent, left, 1684, fit(urgent, 34, inner), INK);
  text('dodonext.com/play/family-code', left, 1728, 26, MUTED, 600);
}
