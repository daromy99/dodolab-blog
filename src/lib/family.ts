// 도도넥스트 패밀리 띠 — 푸터 바로 위에 얇게 깔리는 가로 마퀴(FamilyMarquee.astro)가 읽는 데이터.
// 같은 주체(도도 주식회사·도도넥스트)가 만든 무료 도구로만 가는 길이다 — 다른 회사와의 관계를 뜻하는 말은 쓰지 않는다.
// 사이트마다 '이 사이트 자신'을 가리키는 칩은 빼고 다른 도구로만 보낸다(예: dodonext.com 에서는 Play 실험실이 자기 자신).

export type FamilyToolId = 'benefit' | 'recipe' | 'card' | 'read' | 'pocket' | 'play';

/** 이름 앞의 작은 아이콘 모양 — ServiceIcon.astro 의 모양 키와 같다 */
export type FamilyIconKey = 'find' | 'recipe' | 'card' | 'book' | 'pin' | 'play';

export interface FamilyTool {
  id: FamilyToolId;
  /** 국문 이름 */
  name: string;
  /** 영문 이름 (영문 페이지 /en) */
  nameEn: string;
  /** 이름 옆에 붙는 아주 짧은 한 마디 — 무엇을 하는 도구인지 */
  tag: string;
  tagEn: string;
  href: string;
  icon: FamilyIconKey;
}

export const FAMILY_TOOLS: FamilyTool[] = [
  {
    id: 'benefit',
    name: '새는돈 캘린더',
    nameEn: 'Money Leak Calendar',
    tag: '고정비 손실 진단',
    tagEn: 'Fixed-cost check',
    href: 'https://mybenefitradar.com',
    icon: 'find',
  },
  {
    id: 'recipe',
    name: '오토레시피',
    nameEn: 'AutoRecipe',
    tag: 'AI 입문 가이드',
    tagEn: 'AI guides',
    href: 'https://myautorecipe.com',
    icon: 'recipe',
  },
  {
    id: 'card',
    name: 'AI 명함',
    nameEn: 'GetAICard',
    tag: 'AI 안내데스크',
    tagEn: 'AI card',
    href: 'https://getaicard.com',
    icon: 'card',
  },
  {
    id: 'read',
    name: '하루리드',
    nameEn: 'HaruRead',
    tag: '가족 문해력',
    tagEn: 'Family reading',
    href: 'https://haruread.com',
    icon: 'book',
  },
  {
    id: 'pocket',
    name: '포켓코리아',
    nameEn: 'PocketKorea',
    tag: '방한 여행 도움',
    tagEn: 'Korea travel help',
    href: 'https://pocketkorea.com',
    icon: 'pin',
  },
  {
    id: 'play',
    name: 'Play 실험실',
    nameEn: 'Play Lab',
    tag: '가벼운 웹 실험실',
    tagEn: 'Web experiments',
    href: 'https://dodonext.com/play',
    icon: 'play',
  },
];

/** dodonext.com 자신이 이미 품고 있는 도구 — 이 사이트의 띠에서는 뺀다(헤더·푸터가 이미 /play 로 안내한다) */
export const SELF_ON_DODONEXT: FamilyToolId = 'play';

/** dodonext.com 푸터 위 띠에 그리는 도구 — 자기 자신(Play 실험실)을 뺀 다른 무료 도구 5개 */
export const FAMILY_RIBBON: FamilyTool[] = FAMILY_TOOLS.filter((t) => t.id !== SELF_ON_DODONEXT);
