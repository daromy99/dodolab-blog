// 도도넥스트가 운영하는 서비스 카드. 홈·소개·영문(/en) 페이지가 같은 데이터를 쓴다.
export interface Service {
  /** 공개 프로젝트 번호 (내부 호기 번호를 그대로 쓴다) */
  no: string;
  name: string;
  /** 영문 페이지(/en)에 쓰는 이름 */
  nameEn: string;
  summary: string;
  /** 영문 페이지(/en)에 쓰는 한 줄 소개 */
  summaryEn: string;
  description: string;
  href: string;
  /**
   * 서비스가 실제로 제공하는 언어. 화면의 KR / EN 배지가 이 값을 그대로 그린다.
   * 2026-12-12 에 살아 있는 페이지와 저장소를 직접 확인했다(추측 금지).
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

export type CategorySlug = 'ai-tools' | 'benefits' | 'education' | 'ai-diary';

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
];

export function categoryBySlug(slug: string): Category | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export const SERVICES: Service[] = [
  {
    no: '01',
    name: '혜택레이더',
    nameEn: 'Benefit Radar',
    summary: '정부·지자체 지원금과 숨은 환급금을 조건별로 골라 보여 줍니다.',
    summaryEn: 'Public benefit programs and unclaimed refunds, filtered by your own eligibility.',
    description:
      '청년월세·긴급복지 같은 지원사업을 공공 데이터로 모아 AI 3줄 요약, 자격 조건, 준비 서류 체크리스트를 붙였습니다. 마감이 지나기 전에 확인할 수 있게 정리합니다.',
    href: 'https://mybenefitradar.com',
    // 확인: mybenefitradar.com 은 <html lang="ko"> 하나뿐이고 /en 은 404. 저장소 benefit-radar 에도 영문 라우트·i18n 이 없다.
    languages: ['KR'],
    tagsEn: ['Benefits', 'Refunds', 'Checklist'],
    tags: ['지원금', '환급금', '체크리스트'],
    category: 'benefits',
  },
  {
    no: '02',
    name: '오토레시피',
    nameEn: 'Auto Recipe',
    summary: 'AI를 처음 쓰는 사람도 복사 한 번으로 따라 하는 입문 가이드.',
    summaryEn: 'Copy-and-follow guides that get a first-time AI user through the basics.',
    description:
      'AI 화면 꾸미기, 말투와 지침 세트, 쉬운 자동화 입문까지. 화면 그대로 따라 할 수 있는 가이드와 무료 도구를 모았습니다.',
    href: 'https://myautorecipe.com',
    // 확인: myautorecipe.com 은 hreflang ko/en/x-default 를 내보내고 /en 이 실제 영문 페이지로 열린다(2026-12-12).
    languages: ['KR', 'EN'],
    tagsEn: ['AI basics', 'Guides', 'Free tools'],
    tags: ['AI 입문', '가이드', '무료 도구'],
    category: 'ai-tools',
  },
  {
    no: '05',
    name: 'AI 명함',
    nameEn: 'AI Business Card',
    summary: 'AI가 읽는 내 가게 명함과, 놓친 문의를 받아 주는 인박스.',
    summaryEn: 'A shop card that AI assistants can read, plus an inbox that catches missed inquiries.',
    description:
      '가게 정보·서비스·상담 가능 시간·FAQ를 한 번 넣으면 사람이 보는 모바일 명함과 AI가 읽는 주소가 함께 만들어집니다. 10초 무료 AI 가독성 진단으로 내 가게가 AI 답변에 나오는지 확인할 수 있습니다.',
    href: 'https://getaicard.com',
    // 확인: getaicard.com 은 hreflang ko/en/x-default, ?lang=en 이 <html lang="en"> 영문 화면을 준다. packages/i18n 에 ko·en 메시지가 있다.
    languages: ['KR', 'EN'],
    tagsEn: ['AI search', 'Inquiry inbox', 'Small business'],
    tags: ['AI 검색', '문의 인박스', '1인 사업자'],
    category: 'ai-tools',
  },
  {
    no: '06',
    name: '하루리드',
    nameEn: 'Haruread',
    summary: '아이가 오늘의 이야기를 읽고 부모에게 설명하는 문해력 루틴.',
    summaryEn: 'A daily routine where a child reads a story and explains it to a parent in their own words.',
    description:
      '아이가 뉴스 이야기를 읽고 엄마·아빠에게 자기 말로 설명하면 기록이 쌓입니다. 설명하는 힘을 기르는 가족용 데일리 서비스입니다.',
    href: 'https://haruread.com',
    // 확인: haruread.com 은 <html lang="ko"> 뿐이고 /en 은 404. 저장소 haruread 에도 i18n·영문 라우트가 없다.
    languages: ['KR'],
    tagsEn: ['Reading', 'Elementary', 'Family'],
    tags: ['문해력', '초등', '가족'],
    category: 'education',
  },
];
