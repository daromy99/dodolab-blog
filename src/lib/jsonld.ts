import { absoluteUrl, SITE_NAME, SITE_NAME_EN, SITE_URL, SITE_TAGLINE, CONTACT_EMAIL, OPERATOR_NAME } from './site';

type Json = Record<string, unknown>;

export function websiteLd(): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    alternateName: SITE_NAME_EN,
    url: SITE_URL,
    inLanguage: 'ko-KR',
    description: SITE_TAGLINE,
    publisher: { '@type': 'Organization', name: OPERATOR_NAME },
  };
}

export function organizationLd(): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    legalName: OPERATOR_NAME,
    url: SITE_URL,
    description: '생활 속 문제를 작은 웹서비스로 푸는 1인 법인 연구소',
    email: CONTACT_EMAIL,
  };
}

export function breadcrumbLd(items: Array<{ name: string; path: string }>): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: absoluteUrl(it.path),
    })),
  };
}

export function blogLd(posts: Array<{ title: string; path: string; date: string }>): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: `${SITE_NAME} 블로그`,
    url: absoluteUrl('/blog'),
    inLanguage: 'ko-KR',
    blogPost: posts.slice(0, 10).map((p) => ({
      '@type': 'BlogPosting',
      headline: p.title,
      url: absoluteUrl(p.path),
      datePublished: p.date,
    })),
  };
}

export interface PostLdInput {
  title: string;
  description: string;
  path: string;
  date: string;
  updated?: string;
  category: string;
  tags?: string[];
}

export function blogPostingLd(post: PostLdInput): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description,
    url: absoluteUrl(post.path),
    mainEntityOfPage: { '@type': 'WebPage', '@id': absoluteUrl(post.path) },
    inLanguage: 'ko-KR',
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    articleSection: post.category,
    keywords: post.tags?.join(', '),
    // 글은 도도랩의 AI 비서가 쓰고 사람이 검토한다는 사실을 구조화 데이터에도 남긴다.
    author: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    publisher: { '@type': 'Organization', name: OPERATOR_NAME, url: SITE_URL },
  };
}
