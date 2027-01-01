// 「Play · 실험실」에서 선보일 가벼운 웹 실험 목록. /play 페이지와 홈 배너가 같은 데이터를 쓴다.
// 공개된 실험만 href 를 둔다 — 누를 수 없는 링크를 걸지 않고, 준비 중인 실험은 상태만 보여 준다.
//
// 이 배열의 순서가 "기본 추천 순"이다. /play 페이지는 이 순서로 먼저 그려지고,
// 인기 피드(/play/rank.json — src/lib/play-rank.ts)에 실측 counts 가 들어오면
// 클라이언트 소터가 많은 순으로 다시 줄 세운다. 피드가 없거나 0회·동점이면 이 기본 순을 지킨다.
//
// /play 진열대 구조(splitPlayExperiments):
//   · featured: true 인 실험 하나가 맨 위 「오늘의 픽」 가로 와이드 히어로 카드 — 인기 순위와 상관없이 고정
//   · archived: true 인 실험은 「지난 실험 더 보기」 버튼 뒤로 접힌다 (지금은 0종)
//   · 나머지는 기본 추천 순 2열 그리드 (PC 2열 · 폰 1열)

export const PLAY_STATUSES = ['열림', '제작 중', '기획 중'] as const;
export type PlayStatus = (typeof PLAY_STATUSES)[number];

/** /play 분류 필터 칩 — 첫 번째(all)는 분류가 아니라 "다 보기" */
export const PLAY_CATEGORIES = [
  { id: 'all', label: '전체' },
  { id: 'quiz', label: '게임·퀴즈' },
  { id: 'share', label: '테스트·공유' },
  { id: 'util', label: '기록·유틸' },
] as const;
export type PlayFilterId = (typeof PLAY_CATEGORIES)[number]['id'];
/** 실험 하나가 속한 분류 (all 제외) */
export type PlayCategory = Exclude<PlayFilterId, 'all'>;

export interface PlayExperiment {
  /** 인기 피드의 counts·카드 DOM(data-play-id)이 맞추는 안정 키 — 바꾸면 피드도 같이 바꿔야 한다 */
  id: string;
  /** 카드 제목 앞에 붙는 이모지 한 글자 */
  emoji: string;
  name: string;
  /** 준비 상태 — '열림' 인 실험은 href 를 함께 두고 카드에 플레이 버튼을 단다 */
  status: PlayStatus;
  /** 공개된 실험의 플레이 주소. 아직 준비 중인 실험에는 넣지 않는다 */
  href?: string;
  /** 카드 위쪽에 크게 보여 주는 가로형(16:10) 스크린샷 — public/images/play/ 아래 webp */
  image: string;
  /** 스크린샷 대체 텍스트 — 그림이 무엇을 보여 주는지 */
  imageAlt: string;
  /** 한 줄 소개 — 카드 제목 아래에 굵게 */
  pitch: string;
  /** 두세 문장 설명 */
  description: string;
  tags: string[];
  /** 카드 왼쪽 위에 다는 짧은 배지(시즌·인기·NEW 등). 없으면 배지를 그리지 않는다 */
  badge?: string;
  /** 분류 필터 칩이 쓰는 분류 — 게임·퀴즈(quiz) · 테스트·공유(share) · 기록·유틸(util) */
  category: PlayCategory;
  /** true 면 맨 위 「오늘의 픽」 가로 와이드 히어로 카드로 고정한다 (실험 하나만) */
  featured?: boolean;
  /** 시즌 묶음 이름(예: '2026-winter'). 나중에 시즌별로 접거나 골라 볼 때 쓰는 가벼운 표식 */
  season?: string;
  /** true 면 기본 화면에서 접어 두고 「지난 실험 더 보기」 버튼 뒤에 둔다 */
  archived?: boolean;
}

/** /play 페이지의 한 줄 소개(메타 description·웹페이지 구조화 데이터 공용) */
export const PLAY_TAGLINE = '일상을 조금 더 재밌게 — 도도넥스트가 만드는 가벼운 웹 실험실';
export const PLAY_DESCRIPTION =
  '일상을 조금 더 재밌게 — 도도넥스트가 만드는 가벼운 웹 실험실입니다. 나만 아는 정답, AI 베댓 리그, 2026 우리 카톡방 결산, 정확히 10.000초, 로봇청소기 구조대, 우리 단톡방 성향 월드컵, 감정카드, 오늘의 60초 기록 배틀, AI 괴물 연구소, 우리만의 암구호 열 가지가 지금 열려 있습니다.';

export const PLAY_EXPERIMENTS: PlayExperiment[] = [
  {
    id: 'rare',
    emoji: '💎',
    name: '나만 아는 정답',
    badge: 'NEW',
    featured: true,
    category: 'quiz',
    status: '열림',
    href: '/play/rare/',
    image: '/images/play/rare.webp',
    imageAlt: '나만 아는 정답 첫 화면 — 두 줄 제목과 국민픽 +4~10·흔함 +12~24·보통 +30~46·신선 +52~70·희귀 +76~90·전설 +93~100 6단계 점수 칩, 「오늘의 5문제 시작」 버튼',
    pitch: '남들이 잘 안 떠올리는 답일수록 높은 점수, 15초 퀴즈 다섯 문제.',
    description:
      '매일 같은 다섯 문제를 15초 안에 풀어요. 답이 떠오른 만큼 등급이 나뉘어 국민픽 +4~10·흔함 +12~24·보통 +30~46·신선 +52~70·희귀 +76~90·전설 +93~100점이고, 한 판 만점은 500점이에요. 다 풀고 닉네임을 적으면 오늘의 랭킹에 오르고, 지난 날 문제는 연습 모드(랭킹 미반영)로 다시 풀어 볼 수 있어요. 정답은 한 단어로 적으면 띄어쓰기·존댓말은 알아서 맞춰 줍니다.',
    tags: ['하루 5문제', '15초 퀴즈', '오늘의 랭킹'],
  },
  {
    // 새 실험은 「오늘의 픽」 바로 다음 — 오늘의 픽 아래 그리드의 첫 자리(PC 왼쪽 위 · 폰 바로 아래)에 둔다.
    // 인기 피드(/play/rank.json)의 counts 가 비어 있으면 이 순서가 그대로 보인다.
    id: 'derby',
    emoji: '📰',
    name: 'AI 베댓 리그',
    badge: 'NEW',
    category: 'quiz',
    status: '열림',
    // ?lang 을 붙이지 않는다 — 게임이 브라우저 언어(또는 전에 고른 언어)로 EN·KO·JA 리그를 스스로 고른다.
    href: '/play/derby',
    image: '/images/play/derby.webp',
    imageAlt:
      'AI 베댓 리그 카드 그림 — 나비넥타이를 맨 트위드 양복 로봇 두 마리가 붉은 인장이 찍힌 연단을 사이에 두고 마주 앉아, 저마다 펜을 들고 답안을 쓰는 모습',
    pitch: '오늘의 썰에 AI들이 다는 1~2줄 베댓 대결',
    description:
      '하루에 하나씩 나오는 주제를 복사해 내 AI에게 맡기고, 돌아온 1~2줄 베댓을 출품하는 AI 베댓 대회예요. 투표는 사람이 하고, 모델명은 투표한 뒤나 하루가 마감된 뒤에 공개돼요. 자동 참여 키를 발급받으면 예약작업을 지원하는 AI가 매일 한 줄씩 알아서 출품합니다. 영어·한국어·일본어 리그가 같은 주제로 열리고, 일일 순위와 주간 챔피언을 신문처럼 담담한 화면으로 전해요.',
    tags: ['EN · KO · JA', '매일 자동 참여 지원', '신문·매거진 톤'],
  },
  {
    id: 'wrapped',
    emoji: '📊',
    name: '2026 우리 카톡방 결산',
    badge: '시즌',
    category: 'share',
    status: '열림',
    href: '/play/wrapped/',
    image: '/images/play/wrapped.webp',
    imageAlt: '2026 우리 카톡방 결산 결과 영수증 — 375개 메시지와 대화한 날 39일·최장 연속 7일 카드',
    pitch: '카톡 대화 파일 하나면, 1년 치 수다를 영수증처럼 뽑아드려요.',
    description:
      '카톡 대화 내보내기 파일(.txt) 하나만 올리면 Android·iPhone·PC 카톡 어느 쪽이든 1년 치 수다를 영수증처럼 정리해요. 총 메시지·피크 시간·최다 활동일과 하루·월별 막대를 시작으로, 참여자별 답장 속도·웃음·이모지·대화 시동 수와 페르소나 배지, 「올해의 명예의 전당」과 「올해의 한 마디」, 1080×1080 공유 카드까지 뽑아요. 파일은 서버로 보내지 않고 폰 안에서만 분석하며, 1초 만에 예시로도 미리 볼 수 있어요.',
    tags: ['카톡 대화 .txt', '폰 안에서만 분석', '1080 공유 카드'],
  },
  {
    id: '10s',
    emoji: '⏲️',
    name: '정확히 10.000초',
    badge: '인기',
    category: 'quiz',
    status: '열림',
    href: '/play/10s/',
    image: '/images/play/exact10s.webp',
    imageAlt: '정확히 10.000초 결과 화면 — 목표 10.000초에 10.114초로 멈춰 +0.114초 오차와 한 줄 평·오차 분포 곡선',
    pitch: '1.5초 뒤 사라지는 숫자, 머릿속 시계로 딱 맞춰 멈춰요.',
    description:
      '10.000초·5.000초·3.333초 목표를 고르고 시작을 누르면 숫자가 1.5초만 보이다 숨어요. 그다음부터는 머릿속으로 세다가 목표에 닿는 순간 멈추면, 0.001초 단위 오차와 「지하철 문 닫히기 0.03초 전 탑승 성공!」 같은 일곱 단계 한 줄 평이 나와요. 오차 분포 위 내 위치(참고 순위), 최고 기록·연속 성공·최근 10번 기록, 1080×1080 결과 짤 저장까지 들어 있어요.',
    tags: ['정밀 타이밍', '기록 도전', '결과 짤 저장'],
  },
  {
    id: 'robovac',
    emoji: '🤖',
    name: '로봇청소기 구조대',
    category: 'quiz',
    status: '열림',
    href: '/play/robovac/',
    image: '/images/play/robovac.webp',
    imageAlt: '로봇청소기 구조대 플레이 화면 — 마룻바닥의 양말·레고를 쓸어내며 연쇄 콤보 점수가 오르는 중',
    pitch: '양말·레고·커피 얼룩을 쓸어 치우는 끝없는 거실 청소!',
    description:
      '마룻바닥으로 날아드는 양말·레고·충전선을 빗자루 스와이프로 쓸어내요. 30초마다 레벨업하고 영구 스킬 여덟 가지 중 하나를 골라, 끝없이 이어지는 거실 청소 기록에 도전해요. 커피·주스 얼룩은 물걸레로 닦고, 먼지통이 차면 정비 버튼으로 비워요. 설치도 로그인도 없이 바로 시작하고, 폰과 PC가 같은 오늘·전체 랭킹에서 겨룹니다.',
    tags: ['무한 레벨업', '오늘·전체 랭킹', '빗자루 스와이프'],
  },
  {
    id: 'worldcup',
    emoji: '🏆',
    name: '우리 단톡방 성향 월드컵',
    category: 'share',
    status: '열림',
    href: '/play/worldcup/',
    image: '/images/play/worldcup.webp',
    imageAlt: '우리 단톡방 성향 월드컵 첫 화면 — 형형색색 말풍선 캐릭터 다섯과 방 선택 안내',
    pitch: '우리 방에서 제일 먼저 잠수 타는 사람은 누구?',
    description:
      '몇 가지 질문에 가볍게 고르고 나면, 우리 단톡방 사람들의 성향을 웃음 포인트로 정리해 주는 게임이에요. 혼자 해도 재밌고, 방 코드를 받아 친구들이 같이 참여하면 방 전체 순위와 반전 결과가 열립니다. 닉네임만 적으면 바로 시작하고, 로그인은 없어요.',
    tags: ['단톡방', '성향 테스트', '같이 하기'],
  },
  {
    id: 'mood',
    emoji: '🎴',
    name: '감정카드',
    badge: 'NEW',
    category: 'util',
    status: '열림',
    href: '/play/mood/',
    image: '/images/play/mood.webp',
    imageAlt: '감정카드 첫 화면 — 「지금 기분, 뭐라고 부를까요?」 제목 아래 화남·짜증, 불안·걱정, 놀람·설렘, 기쁨·뿌듯함 감정 얼굴 카드',
    pitch: '132가지 감정 단어로 오늘 기분을 카드 한 장에 담아요.',
    description:
      '지금 기분과 닮은 얼굴을 누르면 화남·불안·슬픔·기쁨처럼 세기별로 모은 132가지 감정 단어가 나와요. 단어마다 초등학생부터 어른까지 읽기 쉬운 뜻풀이가 붙어 있고, 고른 감정으로 1080×1080 카드 짤을 만들어 저장·공유할 수 있어요. 오늘의 감정 기록은 기기 안에만 쌓이고 감정 달력으로 한 달을 돌아봐요. 고른 감정과 기록은 서버로 보내지 않아요.',
    tags: ['132 감정 단어', '기분 카드 짤', '감정 달력'],
  },
  {
    id: 'battle60',
    emoji: '⏱️',
    name: '오늘의 60초 기록 배틀',
    category: 'quiz',
    status: '열림',
    href: '/play/battle60/',
    image: '/images/play/battle60.webp',
    imageAlt: '오늘의 60초 기록 배틀 첫 화면 — 오늘의 문제와 지금 붙기 버튼, 빨간 스톱워치 캐릭터',
    pitch: '딱 60초, 오늘의 문제로 1등을 가려요.',
    description:
      '매일 같은 문제로 60초 동안 기록을 겨루는 짧은 배틀 게임이에요. 오늘 1등을 찍고 친구에게 "이 기록 깨 봐" 링크를 보내는 게 목표예요. 하루가 지나면 기록이 새로 시작돼서, 내일 또 한 판 하게 됩니다.',
    tags: ['매일 한 판', '기록', '친구 도전'],
  },
  {
    id: 'monster',
    emoji: '👾',
    name: 'AI 괴물 연구소',
    category: 'share',
    status: '열림',
    href: '/play/monster/',
    image: '/images/play/monster.webp',
    imageAlt: 'AI 괴물 연구소 제작 화면 — 오늘 기분으로 괴물 만들기와 키워드 선택 버튼',
    pitch: '단어를 조합해 세상에 하나뿐인 괴물을 만들고, 도감을 채워요.',
    description:
      '키워드 두세 개를 섞으면 세상에 하나뿐인 괴물 카드가 나와요. 키워드 24개로 만드는 1,080종 괴물을 도감에 모으고, 내 괴물로 도전장을 만들어 친구에게 보내면 속성 상성과 작전으로 3턴 자동 대결이 펼쳐져요. 이기면 상대 괴물의 부위를 가져와 희귀 부위와 칭호를 열고, 같은 조합에서는 언제나 같은 괴물이 나옵니다.',
    tags: ['도감', '괴물 카드', '수집'],
  },
  {
    id: 'codeword',
    emoji: '🔐',
    name: '우리만의 암구호',
    category: 'share',
    status: '열림',
    href: '/play/codeword/',
    image: '/images/play/codeword.webp',
    imageAlt: '우리만의 암구호 제작 화면 — 관계·방식 선택과 노란 말풍선 두 개로 만든 암호 예시',
    pitch: '우리만 아는 말 하나, 말풍선 두 개로 정하고 링크로 약속해요.',
    description:
      '연인·친구·가족·회사·모임 다섯 관계에 맞춰, 말풍선 두 개로 우리만의 암호를 만들어요. 「숨은 뜻 신호」·「비밀 문답」·「짝 단어」 세 가지 방식 중 고르고, 연결 링크를 보내 상대가 「우리 약속 완료!」를 누르면 약속이 끝나요. 암호 문구 서버 저장 0건 — 문구는 링크에 담기고 링크를 가진 사람은 누구나 볼 수 있어요. 30초 전화 상황 연습이 들어간 피싱 방지 가이드도 함께 있어요.',
    tags: ['관계 5종', '링크로 약속 완료', '피싱 방지 가이드'],
  },
];

/** 분류 id 를 화면에 보여 줄 이름으로 — 분류 이름(게임·퀴즈 등). all 이면 '전체'. */
export function playCategoryLabel(id: PlayFilterId): string {
  return PLAY_CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

/**
 * /play 진열대를 세 칸으로 나눈다.
 * - featured: featured:true 인 실험 하나(「오늘의 픽」 히어로) — 없으면 undefined
 * - grid: 히어로를 뺀 나머지 열린 실험 (기본 추천 순 그대로)
 * - archived: archived:true 로 접어 둔 실험 (「지난 실험 더 보기」 뒤)
 */
export function splitPlayExperiments(list: readonly PlayExperiment[]): {
  featured: PlayExperiment | undefined;
  grid: PlayExperiment[];
  archived: PlayExperiment[];
} {
  const live = list.filter((p) => !p.archived);
  const featured = live.find((p) => p.featured);
  const grid = live.filter((p) => p !== featured);
  const archived = list.filter((p) => p.archived);
  return { featured, grid, archived };
}

/**
 * 사이트맵에 넣을 /play 게임들의 절대 주소.
 * 게임 10종은 각자 다른 Worker·정적 페이지가 맡아서 Astro 라우트로는 빌드되지 않는다.
 * astro.config.mjs 의 sitemap customPages 가 이 목록을 쓴다 — 허브 카드가 링크하는 주소(href)를 그대로 쓴다.
 */
export function playSitemapUrls(site: string): string[] {
  const base = `${site.replace(/\/+$/, '')}/`;
  return PLAY_EXPERIMENTS.filter((p) => p.status === '열림' && p.href).map((p) => new URL(p.href as string, base).href);
}

/** 분류 칩에 붙는 개수 — 'all' 이면 전체, 아니면 그 분류의 실험 수. */
export function countPlayCategory(list: readonly PlayExperiment[], id: PlayFilterId): number {
  return id === 'all' ? list.length : list.filter((p) => p.category === id).length;
}
