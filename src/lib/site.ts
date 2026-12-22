// 도도넥스트 사이트 전역 설정. 빌드 시점에 환경변수를 읽어 도메인·연락처를 바꿀 수 있다.
// 실제 도메인은 dodonext.com 이고, PUBLIC_SITE_URL 로 덮어쓸 수 있다.

function env(name: string): string | undefined {
  const fromVite = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.[name];
  const fromProc = typeof process !== 'undefined' ? process.env[name] : undefined;
  const v = fromProc ?? fromVite;
  return v && v.length > 0 ? v : undefined;
}

/** 기본 주소. PUBLIC_SITE_URL 로 덮어쓴다. */
export const DEFAULT_SITE_URL = 'https://dodonext.com';

export const SITE_URL = (env('PUBLIC_SITE_URL') ?? DEFAULT_SITE_URL).replace(/\/$/, '');
export const SITE_NAME = '도도넥스트';
export const SITE_NAME_EN = 'DODO NEXT';
export const SITE_TAGLINE = '바뀌는 내일이 낯설지 않도록, 오늘의 작은 도구를 만듭니다';
export const SITE_TAGLINE_EN = "So tomorrow doesn't feel strange, we build one small tool today";
export const SITE_DESCRIPTION =
  '바뀌는 내일이 낯설지 않도록, 오늘 쓸 수 있는 작은 도구를 만듭니다. 도도 주식회사가 운영하는 도도넥스트의 혜택레이더·오토레시피·AI 명함·하루리드·포켓코리아와 블로그를 한곳에서 안내합니다.';
export const SITE_DESCRIPTION_EN =
  "DODO NEXT is a web product studio run by DODO INC. So tomorrow doesn't feel strange, we build small tools you can use today — benefit search, AI-ready business cards, AI onboarding guides, a family reading routine and a Korea travel helper for visitors.";
export const SITE_STUDIO_DESCRIPTION = '바뀌는 내일이 낯설지 않도록, 오늘의 작은 도구를 만드는 웹 제품 스튜디오';

/** 사이트 운영 주체. 대표자 실명·사업자번호는 공개 정보 확정 전까지 넣지 않는다. */
export const OPERATOR_NAME = '도도 주식회사';
export const OPERATOR_NAME_EN = 'DODO INC';
export const CONTACT_EMAIL = env('PUBLIC_CONTACT_EMAIL') ?? 'dodoinc.kr@gmail.com';

/**
 * Cloudflare Web Analytics 토큰. PUBLIC_CF_ANALYTICS_TOKEN 으로만 넣고, 비어 있으면 비콘을 아예 싣지 않는다.
 * 값이 공개되는 자리(HTML)에 그대로 실리므로 비밀이 아니지만, 저장소에 적어 두지 않고 배포 변수로 둔다.
 */
export const CF_ANALYTICS_TOKEN = env('PUBLIC_CF_ANALYTICS_TOKEN') ?? '';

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
  { href: '/play', label: 'Play' },
  { href: '/about', label: '소개' },
] as const;

/** 영문 페이지(/en) 상단 메뉴. 블로그는 아직 영문 글이 없어 국문 블로그로 보낸다. */
export const NAV_LINKS_EN = [
  { href: '/en', label: 'Home' },
  { href: '/en#services', label: 'Services' },
  { href: '/blog', label: 'Blog' },
  { href: '/about', label: 'About' },
] as const;
