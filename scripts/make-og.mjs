/**
 * OG 이미지(1200×630)와 애플 터치 아이콘(180×180)을 만든다.
 *   node scripts/make-og.mjs
 * 결과: public/og/default.png, public/apple-touch-icon.png
 * (sharp 는 devDependency — 이미 생성된 PNG 를 커밋하므로 배포에는 필요 없다)
 */
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const NAVY = '#0A1730';
const NAVY_2 = '#12274A';
const SPARK = '#FFC93C';

const spark = (x, y, r) => `
  <path d="M${x} ${y - r}c${r * 0.14} ${r * 0.64} ${r * 0.36} ${r * 0.86} ${r} ${r}
           -${r * 0.64} ${r * 0.14} -${r * 0.86} ${r * 0.36} -${r} ${r}
           -${r * 0.14} -${r * 0.64} -${r * 0.36} -${r * 0.86} -${r} -${r}
           ${r * 0.64} -${r * 0.14} ${r * 0.86} -${r * 0.36} ${r} -${r}Z" fill="${SPARK}"/>`;

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${NAVY}"/>
  <g opacity="0.16" stroke="#ffffff" stroke-width="1">
    ${Array.from({ length: 13 }, (_, i) => `<line x1="${i * 100}" y1="0" x2="${i * 100}" y2="630"/>`).join('')}
    ${Array.from({ length: 7 }, (_, i) => `<line x1="0" y1="${i * 100}" x2="1200" y2="${i * 100}"/>`).join('')}
  </g>
  <rect x="0" y="0" width="1200" height="8" fill="${SPARK}"/>
  ${spark(96, 118, 26)}
  <text x="134" y="132" font-family="Noto Sans CJK KR, sans-serif" font-size="30" font-weight="700" fill="#ffffff" letter-spacing="6">DODO NEXT</text>

  <text x="96" y="300" font-family="Noto Sans CJK KR, sans-serif" font-size="86" font-weight="800" fill="#ffffff">생활 속 문제를,</text>
  <text x="96" y="404" font-family="Noto Sans CJK KR, sans-serif" font-size="86" font-weight="800" fill="${SPARK}">작은 웹서비스로</text>
  <text x="96" y="500" font-family="Noto Sans CJK KR, sans-serif" font-size="56" font-weight="700" fill="#ffffff">풉니다</text>
  <text x="250" y="500" font-family="Noto Sans CJK KR, sans-serif" font-size="34" font-weight="500" fill="#C9D4E6">— 도도 주식회사의 작은 연구소</text>

  <rect x="96" y="552" width="466" height="46" rx="23" fill="${NAVY_2}"/>
  <text x="122" y="583" font-family="Noto Sans CJK KR, sans-serif" font-size="22" font-weight="600" fill="#9FB2CE">dodonext.com · 지원금 · AI 도구 · 글쓰기</text>
</svg>`;

const icon = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 48 48">
  <rect width="48" height="48" rx="11" fill="${NAVY}"/>
  ${spark(24, 25, 12)}
  <circle cx="34" cy="35" r="2.6" fill="${SPARK}" fill-opacity="0.6"/>
</svg>`;

mkdirSync('public/og', { recursive: true });

await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toFile('public/og/default.png');
await sharp(Buffer.from(icon)).png().resize(180, 180).toFile('public/apple-touch-icon.png');

console.log('✅ public/og/default.png, public/apple-touch-icon.png 생성');
