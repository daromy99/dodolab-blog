import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

// 글은 src/content/blog/*.md 하나만 추가하면 목록·카테고리·RSS·사이트맵에 자동 반영된다.
const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string().min(4).max(80),
    description: z.string().min(30).max(200),
    /** YYYY-MM-DD (발행일) */
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    /** YYYY-MM-DD (수정일, 없으면 발행일) */
    updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    category: z.enum(['ai-tools', 'benefits', 'education', 'ai-diary', 'play-lab', 'story']),
    tags: z.array(z.string()).default([]),
    /** true 면 목록·RSS·사이트맵에서 빠진다(초안). */
    draft: z.boolean().default(false),
    /** 홈·목록에 크게 걸 글 */
    featured: z.boolean().default(false),
  }),
});

export const collections = { blog };
