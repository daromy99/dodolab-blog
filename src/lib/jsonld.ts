import { absoluteUrl, SITE_NAME, SITE_NAME_EN, SITE_URL, SITE_STUDIO_DESCRIPTION, SITE_TAGLINE, CONTACT_EMAIL, OPERATOR_NAME, OPERATOR_NAME_EN } from './site';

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
    alternateName: SITE_NAME_EN,
    legalName: OPERATOR_NAME,
    url: SITE_URL,
    description: SITE_STUDIO_DESCRIPTION,
    email: CONTACT_EMAIL,
  };
}

/** 영문 페이지(/en)용 웹페이지 구조화 데이터 */
export function webPageLd(input: { path: string; name: string; description: string; inLanguage: string }): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: input.name,
    description: input.description,
    url: absoluteUrl(input.path),
    inLanguage: input.inLanguage,
    isPartOf: { '@type': 'WebSite', name: SITE_NAME_EN, url: SITE_URL },
    publisher: { '@type': 'Organization', name: OPERATOR_NAME, alternateName: OPERATOR_NAME_EN, url: SITE_URL },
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
    // 글의 저자·발행 주체는 도도넥스트와 그 운영 법인이다.
    author: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    publisher: { '@type': 'Organization', name: OPERATOR_NAME, url: SITE_URL },
  };
}
