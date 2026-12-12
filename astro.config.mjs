import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// src/lib/site.ts 의 DEFAULT_SITE_URL 과 같은 값이어야 한다(빌드 시 환경변수로 덮어쓴다).
const DEFAULT_SITE_URL = 'https://dodolab-blog.dodoinc.workers.dev';

const site = process.env.PUBLIC_SITE_URL || DEFAULT_SITE_URL;
const isProduction = process.env.SITE_ENV === 'production';

// 프로덕션 빌드인데 실제 도메인(PUBLIC_SITE_URL)이 없으면 canonical·사이트맵이
// workers.dev 주소로 나간다. 빌드를 멈추는 대신 경고를 남기고, CI 는 프리뷰 모드로 먼저 검증한다.
const siteGuard = {
  name: 'dodolab-site-guard',
  hooks: {
    'astro:config:setup': () => {
      if (isProduction && !process.env.PUBLIC_SITE_URL) {
        console.warn(
          `[site guard] PUBLIC_SITE_URL 이 없어 기본 주소(${DEFAULT_SITE_URL})로 빌드합니다. 도메인을 연결했다면 변수로 실제 주소를 넣으세요.`,
        );
      }
    },
  },
};

export default defineConfig({
  site,
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [
    siteGuard,
    sitemap({
      // 404 페이지는 사이트맵에 넣지 않는다. 초안 글은 라우트에서 아예 만들지 않는다.
      filter: (page) => !page.includes('/404'),
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
