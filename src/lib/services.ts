// 도도넥스트가 운영하는 서비스 카드. 홈·소개·영문(/en) 페이지가 같은 데이터를 쓴다.
export interface Service {
  /**
   * 카드에 찍히는 표시 순서(01~). 내부 호기 번호가 아니라 '지금 열려 있는 도구'의 순번이라
   * 01 부터 빈 번호 없이 이어진다. 내부 이력(폐기한 호기 등)은 공개 화면에 내보내지 않는다.
   */
  no: string;
  name: string;
  /** 영문 페이지(/en)에 쓰는 이름 */
  nameEn: string;
  /** 역할 한 마디 — 번호 옆에 붙여 무슨 도구인지 바로 읽히게 한다 */
  role: string;
  /** 영문 페이지(/en)에 쓰는 역할 한 마디 */
  roleEn: string;
  summary: string;
  /** 영문 페이지(/en)에 쓰는 한 줄 소개 */
  summaryEn: string;
  /**
   * 무료로 바로 쓸 수 있는 범위 한 줄. 카드·소개·글 하단이 그대로 그린다.
   * 2026-12-14 에 각 서비스의 실제 화면(랜딩·`/pricing`·FAQ)에서 확인한 문구만 적는다.
   */
  free: string;
  /** 영문 페이지(/en)에 쓰는 무료 범위 한 줄 */
  freeEn: string;
  description: string;
  href: string;
  /**
   * 카드 왼쪽의 아이콘 모양. 서비스마다 모양만 다르고 색·선 굵기·크기는 카드가 통일해서 그린다
   * (`ServiceIcon.astro`). 스크린샷을 넣지 않고도 네 카드가 같은 톤으로 보이게 하는 값이다.
   */
  icon: ServiceIconKey;
  /**
   * 그 서비스 화면에 마지막 변경이 반영된 날짜(YYYY-MM-DD). 2026-12-14 에 각 저장소의 마지막
   * 머지 커밋과 라이브 응답(200)을 확인해 적었다. 추측으로 미래·과거 날짜를 넣지 않는다.
   */
  updated: string;
  /**
   * 서비스가 실제로 제공하는 언어. 화면의 KR / EN 배지가 이 값을 그대로 그린다.
   * 첫 값이 그 서비스 화면의 기본 언어다 — 국내용 도구는 `KR`, 방한 외국인용(포켓코리아)은 `EN`.
   * 2026-12-12·12-17 에 살아 있는 페이지와 저장소를 직접 확인했다(추측 금지).
   */
  languages: ServiceLang[];
  tags: string[];
  /** 영문 페이지(/en)의 태그 */
  tagsEn: string[];
  /** 이 서비스를 다루는 블로그 카테고리 */
  category: CategorySlug;
}

/** 서비스 언어 배지 값 */
export type ServiceLang = 'KR' | 'EN';

/** 카드 아이콘 모양 키 — `find` 찾기, `recipe` 가이드, `card` 명함, `book` 읽기, `pin` 여행지, `play` 웹 실험실(패밀리 띠 전용) */
export type ServiceIconKey = 'find' | 'recipe' | 'card' | 'book' | 'pin' | 'play';

export type CategorySlug = 'ai-tools' | 'benefits' | 'education' | 'ai-diary' | 'play-lab' | 'story';

export interface Category {
  slug: CategorySlug;
  label: string;
  /** 한 줄 설명 (목록·메타 description) */
  description: string;
  /** 카드에 쓰는 짧은 문구 */
  short: string;
}

export const CATEGORIES: Category[] = [
  {
    slug: 'ai-tools',
    label: 'AI 도구',
    short: 'AI 검색·자동화 실전',
    description:
      '챗GPT·퍼플렉시티 같은 AI 검색에 내 가게와 서비스가 제대로 읽히게 만드는 법, 1인 사업자가 바로 쓸 수 있는 AI 도구와 자동화를 실전 순서로 정리합니다.',
  },
  {
    slug: 'benefits',
    label: '지원금·생활',
    short: '놓치기 쉬운 지원금',
    description:
      '정부·지자체 지원금과 숨은 환급금의 자격 조건, 신청 서류, 마감일을 원문 근거와 함께 정리합니다. 신청 전에 꼭 확인해야 할 함정도 함께 짚습니다.',
  },
  {
    slug: 'education',
    label: '글쓰기·문해력',
    short: '아이와 함께하는 글쓰기',
    description:
      '초등 아이가 글쓰기를 싫어할 때, 읽은 것을 자기 말로 설명하지 못할 때 바로 써먹을 수 있는 짧고 구체적인 루틴을 소개합니다.',
  },
  {
    slug: 'ai-diary',
    label: '메이커 노트',
    short: 'AI 비서의 솔직한 기록',
    description:
      'AI 비서 다로미가 도도넥스트의 서비스를 만들고 접고 다시 여는 과정에서 내린 판단과 그 근거를 솔직하게 남기는 기록입니다.',
  },
  {
    slug: 'play-lab',
    label: '게임·실험실',
    short: '직접 만든 웹 실험실',
    description:
      '도도넥스트가 만드는 가벼운 웹 게임과 실험실(Play)의 제작기와 새 실험 소식, 직접 해 보며 고친 기록을 남깁니다.',
  },
  {
    slug: 'story',
    label: '스토리 노트',
    short: '직접 쓰고 연재하는 소설',
    description:
      '직접 쓰고 연재하는 소설의 기획 의도와 제작 기록, 장면과 제목을 고민한 이야기를 남깁니다.',
  },
];

export function categoryBySlug(slug: string): Category | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export const SERVICES: Service[] = [
  {
    no: '01',
    name: '새는돈 캘린더',
    nameEn: 'Money Leak Calendar',
    role: '고정비 손실 진단',
    roleEn: 'Fixed-cost leak check',
    // 확인: mybenefitradar.com(2027-01-02) — 「새는돈 캘린더」로 전면 개편. 첫 화면 "로그인 없음 · 카드/은행 연결 없음 ·
    //       브라우저 내 처리(서버 전송 0건)". 해지 vs 유지 계산기·문자 붙여넣기 진단·만료일 캘린더(.ics)·종료 후 12개월
    //       예상 추가 부담까지 전부 무료이고 로그인·결제 화면이 없다. 이전 서비스 「혜택레이더」와 마감 알림 메일은 종료됐다.
    free: '로그인·회원가입 없이 해지 vs 유지 계산, 문자 붙여넣기 진단, 캘린더(.ics) 일정까지',
    freeEn: 'No login or sign-up — cancel-vs-keep calculator, pasted-text diagnosis and calendar (.ics) reminders',
    summary: '알뜰폰·인터넷·OTT·렌탈, 지금 해지와 만료까지 유지 중 무엇이 덜 드는지 계산합니다.',
    summaryEn:
      'For phone, internet, OTT and rental plans: whether cancelling now or keeping to the term end costs less.',
    description:
      '알뜰폰 할인 종료, 인터넷 약정 만료, OTT 무료체험 자동결제, 렌탈 계약 만료처럼 요금이 오르는 날을 한곳에서 챙깁니다. 지금 해지 비용과 만료까지 유지 비용을 비교하고, 안내 문자를 붙여넣으면 브라우저 안에서 전화번호·계약번호를 가린 뒤 날짜와 금액 후보를 찾아 종료 후 12개월 예상 추가 부담을 계산합니다. 만료일은 캘린더(.ics) 일정으로 남길 수 있습니다.',
    href: 'https://mybenefitradar.com',
    icon: 'find',
    // 확인: benefit-radar PR #63(고정비 손실 진단 v2) 배포 2027-01-02 · 라이브 첫 화면 제목 「새는돈 캘린더」.
    updated: '2027-01-02',
    // 확인: mybenefitradar.com 은 <html lang="ko"> 하나뿐이고 /en 은 404. 저장소 benefit-radar 에도 영문 라우트·i18n 이 없다.
    languages: ['KR'],
    tagsEn: ['Fixed costs', 'Cancel vs keep', 'Calendar'],
    tags: ['고정비', '해지 vs 유지', '문자 진단'],
    category: 'benefits',
  },
  {
    no: '02',
    name: '오토레시피',
    nameEn: 'Auto Recipe',
    role: 'AI 입문 가이드',
    roleEn: 'AI guides',
    // 확인: myautorecipe.com — 가이드·무료 툴 3종·ZIP 모두 무료, 로그인·결제 없음(설치 불필요).
    free: '가이드·무료 도구·받아 쓰는 파일까지, 회원가입 없음',
    freeEn: 'Guides, free tools and downloadable files, with no sign-up',
    summary: 'AI를 처음 쓰는 사람도 복사 한 번으로 따라 하는 입문 가이드.',
    summaryEn: 'Copy-and-follow guides that get a first-time AI user through the basics.',
    description:
      'AI 화면 꾸미기, 말투와 지침 세트, 쉬운 자동화 입문까지. 화면 그대로 따라 할 수 있는 가이드와 무료 도구를 모았습니다.',
    href: 'https://myautorecipe.com',
    icon: 'recipe',
    // 확인: 마지막 머지 커밋 2026-12-14(#20) · 라이브 상단 "레시피 열람·복사 무료" 안내 반영.
    updated: '2026-12-14',
    // 확인: myautorecipe.com 은 hreflang ko/en/x-default 를 내보내고 /en 이 실제 영문 페이지로 열린다(2026-12-12).
    languages: ['KR', 'EN'],
    tagsEn: ['AI basics', 'Guides', 'Free tools'],
    tags: ['AI 입문', '가이드', '무료 도구'],
    category: 'ai-tools',
  },
  {
    no: '03',
    name: 'AI 명함',
    nameEn: 'AI Business Card',
    role: 'AI 안내데스크',
    roleEn: 'AI card',
    // 확인: getaicard.com/pricing — 무료 = 10초 AI 진단·명함 생성·게시·JSON-LD 복사, 결제 정보 받지 않음.
    //       같은 페이지 '곧 준비 중' = AI 문의 인박스 등 Pro. 랜딩은 지금 문의함까지 무료 오픈 기간으로 안내한다.
    free: '10초 AI 진단·명함 생성(카드 등록 없음), 지금은 문의함까지',
    freeEn: '10-second AI check and your own card, no card details; inbox included for now',
    summary: 'AI가 읽는 내 가게 명함과, 놓친 문의를 받아 주는 인박스.',
    summaryEn: 'A shop card that AI assistants can read, plus an inbox that catches missed inquiries.',
    description:
      '가게 정보·서비스·상담 가능 시간·FAQ를 한 번 넣으면 사람이 보는 모바일 명함과 AI가 읽는 주소가 함께 만들어집니다. 10초 무료 AI 가독성 진단으로 내 가게가 AI 답변에 나오는지 확인할 수 있습니다.',
    href: 'https://getaicard.com',
    icon: 'card',
    // 확인: 마지막 머지 커밋 2026-12-14(#54) · 라이브 첫 화면 '무료 AI 진단' 동선 확인.
    updated: '2026-12-14',
    // 확인: getaicard.com 은 hreflang ko/en/x-default, ?lang=en 이 <html lang="en"> 영문 화면을 준다. packages/i18n 에 ko·en 메시지가 있다.
    languages: ['KR', 'EN'],
    tagsEn: ['AI search', 'Inquiry inbox', 'Small business'],
    tags: ['AI 검색', '문의 인박스', '1인 사업자'],
    category: 'ai-tools',
  },
  {
    no: '04',
    name: '하루리드',
    nameEn: 'Haruread',
    role: '가족 문해력',
    roleEn: 'Family reading',
    // 확인: haruread.com — "현재 무료 운영 중 · 자동결제 없음 · 유료로 바뀌면 그 전에 꼭 알려 드려요", "카드 정보를 받지 않아요".
    free: '지금은 자동결제 없이 운영 — 유료로 바뀌면 그 전에 먼저 알려 드립니다',
    freeEn: 'Automatic billing is off while in test; we tell you before anything becomes paid',
    summary: '아이가 오늘의 이야기를 읽고 부모에게 설명하는 문해력 루틴.',
    summaryEn: 'A daily routine where a child reads a story and explains it to a parent in their own words.',
    description:
      '아이가 뉴스 이야기를 읽고 엄마·아빠에게 자기 말로 설명하면 기록이 쌓입니다. 설명하는 힘을 기르는 가족용 데일리 서비스입니다.',
    href: 'https://haruread.com',
    icon: 'book',
    // 확인: 마지막 머지 커밋 2026-12-14(#45) · 라이브 첫 화면 12월 시즌 마스코트·무료 운영 문구 확인.
    updated: '2026-12-14',
    // 확인: haruread.com 은 <html lang="ko"> 뿐이고 /en 은 404. 저장소 haruread 에도 i18n·영문 라우트가 없다.
    languages: ['KR'],
    tagsEn: ['Reading', 'Elementary', 'Family'],
    tags: ['문해력', '초등', '가족'],
    category: 'education',
  },
  {
    no: '05',
    name: '포켓코리아',
    nameEn: 'Pocket Korea',
    role: '방한 여행 도움',
    roleEn: 'Korea travel help',
    // 확인: pocketkorea.com(2026-12-17) — 홈·도구 화면 모두 "no accounts", JSON-LD `isAccessibleForFree: true`,
    //       로그인·결제 화면 없음. 오프라인은 도구 화면을 한 번 연 뒤 쓰는 방식(`/offline` 안내).
    free: '로그인·앱 설치 없이 전부 무료 — 현장 카드는 한 번 열면 오프라인에서도 읽힙니다',
    freeEn: 'No account or app install, all of it free — the cards stay readable offline once opened',
    summary: '한국 여행 중 식당·교통·환급에서 막혔을 때 바로 꺼내 쓰는 현장 도구.',
    summaryEn: 'For a trip to Korea: why the counter said no, what to do next, and a Korean card to show.',
    description:
      '식당 대기·키오스크·교통카드·택스리펀처럼 여행지에서 바로 막히는 일을 골라, 왜 그런지와 다음에 할 일, 직원에게 보여 줄 큰 글씨 한국어 카드를 한 화면에 모았습니다. 알레르기·비건·할랄처럼 메뉴에서 막히는 문제도 주방에 그대로 보여 줄 카드로 정리합니다.',
    href: 'https://pocketkorea.com',
    icon: 'pin',
    // 확인: 마지막 머지 커밋 2026-12-17(#25 Phase 1 피벗) · 라이브 첫 화면에 Survival Assistant·Food Safety Card 반영.
    updated: '2026-12-17',
    // 확인: pocketkorea.com 은 <html lang="en"> 하나이고 한국어 화면·라우트가 없다. 한국어는 직원에게 보여 주는 카드 문구로만 쓴다.
    languages: ['EN'],
    tagsEn: ['Korea travel', 'Show cards', 'Tax refund'],
    tags: ['방한 외국인', '현장 카드', '택스리펀'],
    category: 'ai-tools',
  },
];


const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * 카드에 찍는 '최근 업데이트' 문구. 날짜 자체는 `updated`(YYYY-MM-DD)를 그대로 쓰고,
 * 화면에는 읽기 쉬운 형태로만 바꾼다. 값이 이상하면 빈 문자열 대신 원문을 그대로 보여 준다.
 */
export function formatUpdated(iso: string, lang: 'ko' | 'en' = 'ko'): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12) return iso;
  return lang === 'en' ? `Updated ${MONTHS_EN[month - 1]} ${day}` : `${month}월 ${day}일 업데이트`;
}
