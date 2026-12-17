import type { APIRoute } from 'astro';
import { SITE_URL } from '../lib/site';

/** 검색엔진과 AI 크롤러 모두 허용하고 사이트맵 위치를 알린다. 운영 화면(/ops, /agent)만 막는다. */
export const GET: APIRoute = () =>
  new Response(`User-agent: *\nAllow: /\nDisallow: /ops\nDisallow: /agent/\n\nSitemap: ${SITE_URL}/sitemap-index.xml\n`, {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
