import { getCollection, type CollectionEntry } from 'astro:content';
import { CATEGORIES, type CategorySlug } from './services';

export type Post = CollectionEntry<'blog'>;

/** 발행일 내림차순. 초안은 기본적으로 제외한다. */
export async function getPosts(options: { includeDrafts?: boolean } = {}): Promise<Post[]> {
  const all = await getCollection('blog', ({ data }) => options.includeDrafts === true || data.draft !== true);
  return all.sort((a, b) => (a.data.date < b.data.date ? 1 : a.data.date > b.data.date ? -1 : a.id.localeCompare(b.id)));
}

export function postsByCategory(posts: Post[], category: CategorySlug): Post[] {
  return posts.filter((p) => p.data.category === category);
}

export function categoryCounts(posts: Post[]): Record<CategorySlug, number> {
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c.slug, 0])) as Record<CategorySlug, number>;
  for (const p of posts) counts[p.data.category] += 1;
  return counts;
}

export function postPath(post: Post): string {
  return `/blog/${post.data.category}/${post.id}`;
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일`;
}

/** 한국어 기준 분당 500자로 어림한다(공백 포함). */
export function readingMinutes(body: string | undefined): number {
  const chars = (body ?? '').replace(/\s+/g, '').length;
  return Math.max(1, Math.round(chars / 500));
}

/** 같은 카테고리 글을 먼저, 모자라면 최신 글로 채운다. */
export function relatedPosts(all: Post[], current: Post, limit = 2): Post[] {
  const others = all.filter((p) => p.id !== current.id);
  const same = others.filter((p) => p.data.category === current.data.category);
  const rest = others.filter((p) => p.data.category !== current.data.category);
  return [...same, ...rest].slice(0, limit);
}
