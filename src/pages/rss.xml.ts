import type { APIRoute } from 'astro';
import { getPosts, postPath } from '../lib/posts';
import { categoryBySlug } from '../lib/services';
import { SITE_DESCRIPTION, SITE_NAME, absoluteUrl } from '../lib/site';

/** XML 에서 의미가 있는 문자만 최소한으로 바꾼다. */
function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** 'YYYY-MM-DD' → RFC 822 (RSS pubDate 표준 형식). */
function pubDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 9, 0, 0)).toUTCString();
}

export const GET: APIRoute = async () => {
  const posts = await getPosts();
  const newest = posts[0]?.data.date;

  const items = posts
    .map((post) => {
      const url = absoluteUrl(postPath(post));
      const cat = categoryBySlug(post.data.category);
      return `    <item>
      <title>${esc(post.data.title)}</title>
      <link>${esc(url)}</link>
      <guid isPermaLink="true">${esc(url)}</guid>
      <pubDate>${pubDate(post.data.date)}</pubDate>
      <category>${esc(cat?.label ?? post.data.category)}</category>
      <description>${esc(post.data.description)}</description>
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(`${SITE_NAME} 블로그`)}</title>
    <link>${esc(absoluteUrl('/blog'))}</link>
    <description>${esc(SITE_DESCRIPTION)}</description>
    <language>ko</language>
    <lastBuildDate>${newest ? pubDate(newest) : new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${esc(absoluteUrl('/rss.xml'))}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'content-type': 'application/rss+xml; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  });
};
