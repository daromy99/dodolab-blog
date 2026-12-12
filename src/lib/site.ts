// 도도랩 사이트 전역 설정. 빌드 시점에 환경변수를 읽어 도메인·연락처를 바꿀 수 있다.
// 도메인이 정해지기 전에는 Cloudflare Workers 기본 주소를 쓴다.

function env(name: string): string | undefined {
  const fromVite = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.[name];
  const fromProc = typeof process !== 'undefined' ? process.env[name] : undefined;
  const v = fromProc ?? fromVite;
  return v && v.length > 0 ? v : undefined;
}

/** 도메인 확정 전 기본 주소. PUBLIC_SITE_URL 로 덮어쓴다. */
export const DEFAULT_SITE_URL = 'https://dodolab-blog.dodoinc.workers.dev';

export const SITE_URL = (env('PUBLIC_SITE_URL') ?? DEFAULT_SITE_URL).replace(/\/$/, '');
export const SITE_NAME = '도도랩';
export const SITE_NAME_EN = 'DODO LAB';
export const SITE_TAGLINE = '생활과 사업의 문제를 작은 웹서비스로 푸는 스튜디오';
export const SITE_TAGLINE_EN = 'A web product studio building small, practical services';
export const SITE_DESCRIPTION =
  '도도랩은 도도 주식회사가 운영하는 웹 제품 스튜디오입니다. 지원금·AI 도구·글쓰기처럼 매일 마주치는 문제를 작은 웹서비스로 풀어 내며, 혜택레이더·오토레시피·AI 명함·하루소식과 도도랩 블로그를 한곳에서 안내합니다.';
export const SITE_DESCRIPTION_EN =
  'DODO LAB is a web product studio run by DODO INC. We build small services that solve everyday and business problems — benefit search, AI-ready business cards, AI onboarding guides and a family reading routine.';

/** 사이트 운영 주체. 대표자 실명·사업자번호는 공개 정보 확정 전까지 넣지 않는다. */
export const OPERATOR_NAME = '도도 주식회사';
export const OPERATOR_NAME_EN = 'DODO INC';
export const CONTACT_EMAIL = env('PUBLIC_CONTACT_EMAIL') ?? 'dodoinc.kr@gmail.com';

/** 프로덕션 빌드가 아닐 때(개발·프리뷰)는 전체 noindex 로 둔다. */
export const IS_PRODUCTION = env('SITE_ENV') === 'production';

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

/** 상단 메뉴. 글은 /blog 아래에 있다. */
export const NAV_LINKS = [
  { href: '/', label: '홈' },
  { href: '/blog', label: '블로그' },
  { href: '/#services', label: '도구' },
  { href: '/about', label: '소개' },
] as const;

/** 영문 페이지(/en) 상단 메뉴. 블로그는 아직 영문 글이 없어 국문 블로그로 보낸다. */
export const NAV_LINKS_EN = [
  { href: '/en', label: 'Home' },
  { href: '/en#services', label: 'Services' },
  { href: '/blog', label: 'Blog' },
  { href: '/about', label: 'About' },
] as const;
