#!/usr/bin/env node
/**
 * 공개물 안전 검사.
 *  1) src/content/blog 의 모든 글에 금지어·개인정보가 없는지
 *  2) src 아래 화면 문구(.astro/.ts)에도 같은 규칙을 적용
 *  3) 글 frontmatter 필수 항목과 카테고리 값이 맞는지
 *  4) 제목/설명 길이, 본문 분량 같은 기본 품질 조건
 *
 * 실패하면 exit code 1 로 끝나 빌드·배포를 막는다: `npm run check:content`
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { scan } from './content-rules.mjs';

const ROOT = process.cwd();
const CONTENT_DIR = join(ROOT, 'src/content/blog');
const SCAN_DIRS = ['src/pages', 'src/components', 'src/layouts', 'src/lib'];
const CATEGORIES = new Set(['ai-tools', 'benefits', 'education', 'ai-diary', 'play-lab', 'story']);
/** 규칙 파일·테스트처럼 금지어 자체를 담아야 하는 파일은 검사에서 뺀다. */
const SKIP = new Set(['scripts/content-rules.mjs', 'scripts/check-content.mjs']);

const problems = [];
const warnings = [];

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...walk(path));
    else out.push(path);
  }
  return out;
}

/* ---------- 1. 본문 글 검사 ---------- */
const posts = readdirSync(CONTENT_DIR).filter((f) => /\.(md|mdx)$/.test(f));
if (posts.length === 0) problems.push('src/content/blog 에 글이 하나도 없습니다.');

for (const file of posts) {
  const path = join(CONTENT_DIR, file);
  const text = readFileSync(path, 'utf8');
  const label = `content/blog/${file}`;

  for (const { rule, hits } of scan(text)) {
    problems.push(`${label}: ${rule} → ${hits.join(', ')}`);
  }

  const fm = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!fm) {
    problems.push(`${label}: frontmatter(---)가 없습니다.`);
    continue;
  }
  const head = fm[1];
  const field = (name) => {
    const m = head.match(new RegExp(`^${name}:\\s*(.+)$`, 'm'));
    return m ? m[1].trim() : '';
  };

  const title = field('title').replace(/^["']|["']$/g, '');
  const description = field('description').replace(/^["']|["']$/g, '');
  const date = field('date').replace(/^["']|["']$/g, '');
  const category = field('category').replace(/^["']|["']$/g, '');

  if (title.length < 8 || title.length > 80) problems.push(`${label}: title 길이 ${title.length}자 (8~80)`);
  if (description.length < 50 || description.length > 200) problems.push(`${label}: description 길이 ${description.length}자 (50~200)`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) problems.push(`${label}: date 형식은 YYYY-MM-DD (현재 "${date}")`);
  if (!CATEGORIES.has(category)) problems.push(`${label}: 알 수 없는 category "${category}"`);

  const body = text.slice(fm[0].length).replace(/\s+/g, '');
  if (body.length < 800) warnings.push(`${label}: 본문 ${body.length}자 — 800자 미만은 색인에 불리합니다.`);
  if (/^#\s/m.test(text.slice(fm[0].length))) problems.push(`${label}: 본문에 H1(#)이 있습니다. 제목은 frontmatter가 담당합니다.`);
}

/* ---------- 2. 화면 문구 검사 ---------- */
const codeFiles = SCAN_DIRS.flatMap((d) => walk(join(ROOT, d))).filter((p) => /\.(astro|ts|tsx|js|mjs)$/.test(p));
for (const path of codeFiles) {
  const rel = relative(ROOT, path).split('\\').join('/');
  if (SKIP.has(rel)) continue;
  for (const { rule, hits } of scan(readFileSync(path, 'utf8'))) {
    problems.push(`${rel}: ${rule} → ${hits.join(', ')}`);
  }
}

/* ---------- 3. 결과 ---------- */
if (warnings.length > 0) {
  console.warn(`⚠️  경고 ${warnings.length}건`);
  for (const w of warnings) console.warn(`   - ${w}`);
}

if (problems.length > 0) {
  console.error(`❌ 콘텐츠 안전 검사 실패: ${problems.length}건`);
  for (const p of problems) console.error(`   - ${p}`);
  process.exit(1);
}

console.log(`✅ 콘텐츠 안전 검사 통과 — 글 ${posts.length}편, 코드 파일 ${codeFiles.length}개 검사`);
