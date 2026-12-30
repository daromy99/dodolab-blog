import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FAMILY_RIBBON, FAMILY_TOOLS, SELF_ON_DODONEXT } from '../src/lib/family';

const ROOT = process.cwd();
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

describe('패밀리 띠 데이터 (푸터 바로 위 가로 마퀴)', () => {
  it('도도넥스트가 만든 무료 도구 6개를 알고 있다', () => {
    expect(FAMILY_TOOLS.map((t) => t.id)).toEqual(['benefit', 'recipe', 'card', 'read', 'pocket', 'play']);
    expect(FAMILY_TOOLS.map((t) => t.href)).toEqual([
      'https://mybenefitradar.com',
      'https://myautorecipe.com',
      'https://getaicard.com',
      'https://haruread.com',
      'https://pocketkorea.com',
      'https://dodonext.com/play',
    ]);
  });

  it('dodonext.com 자신(Play 실험실)은 빼고 다른 무료 도구 5개로만 보낸다', () => {
    expect(SELF_ON_DODONEXT).toBe('play');
    expect(FAMILY_RIBBON.map((t) => t.id)).toEqual(['benefit', 'recipe', 'card', 'read', 'pocket']);
    for (const t of FAMILY_RIBBON) {
      expect(t.href, t.name).toMatch(/^https:\/\//);
      expect(t.href, t.name).not.toContain('dodonext.com');
    }
  });

  it('국문·영문 이름과 짧은 한 마디가 비어 있지 않다', () => {
    for (const t of FAMILY_TOOLS) {
      for (const value of [t.name, t.nameEn, t.tag, t.tagEn]) expect(value.trim().length, `${t.id}`).toBeGreaterThan(1);
    }
    expect(FAMILY_TOOLS.find((t) => t.id === 'play')).toMatchObject({ name: 'Play 실험실', nameEn: 'Play Lab' });
  });

  it('정직한 라벨만 쓴다 — 제휴·파트너·후원이라는 말을 쓰지 않는다', () => {
    expect(JSON.stringify(FAMILY_TOOLS)).not.toMatch(/제휴|파트너|후원/);
    const component = read('src/components/FamilyMarquee.astro');
    expect(component).toContain('도도넥스트가 만든 무료 도구');
    expect(component).toContain('More free tools by DodoNext');
    expect(component).not.toMatch(/제휴|파트너|후원/);
    expect(component).not.toMatch(/9,900|Pro\b|유료/);
  });

  it('접근 가능한 nav 이고, 되풀이되는 칩은 읽기·탭 순서에서 뺀다', () => {
    const component = read('src/components/FamilyMarquee.astro');
    expect(component).toContain('<nav aria-label={label}');
    expect(component).toContain('aria-hidden={secondHalf ? \'true\' : undefined}');
    expect(component).toContain('aria-hidden={duplicate ? \'true\' : undefined}');
    expect(component).toContain('tabindex={duplicate ? -1 : undefined}');
    // 링크는 새 탭으로 조용히 열고 opener 를 넘기지 않는다(ServiceCard 와 같은 규칙)
    expect(component).toContain('target="_blank"');
    expect(component).toContain('rel="noopener"');
    // 외부 JS/CSS 의존 없이 CSS 만으로 흐른다
    expect(component).not.toMatch(/<script/);
    expect(component).not.toMatch(/https?:\/\/(?!dodonext\.com)[^'"]*\.(css|js)/);
  });

  it('가로 마퀴 CSS 는 호버·포커스에 멈추고 prefers-reduced-motion 을 지킨다', () => {
    const css = read('src/styles/global.css');
    expect(css).toContain('@keyframes family-marquee');
    expect(css).toContain('animation: family-marquee');
    expect(css).toContain('.family-strip:hover .family-strip__track');
    expect(css).toContain('.family-strip:focus-within .family-strip__track');
    expect(css).toContain('animation-play-state: paused');
    // 모션 줄이기 설정에서는 애니메이션을 끄고 되풀이되는 칩·벌을 숨긴다
    const reduced = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduced).toContain('.family-strip__track');
    expect(reduced).toContain('animation: none');
    expect(reduced).toContain('.family-strip__group[aria-hidden="true"]');
    expect(reduced).toContain('.family-strip__more');
    expect(reduced).toContain('flex-wrap: wrap');
  });

  it('BaseLayout 은 푸터 바로 위에 띠를 한 번 둔다', () => {
    const layout = read('src/layouts/BaseLayout.astro');
    expect(layout.match(/<FamilyMarquee /g)).toHaveLength(1);
    expect(layout.indexOf('<FamilyMarquee')).toBeLessThan(layout.indexOf('<Footer'));
    expect(layout).toContain('<FamilyMarquee lang={lang} />');
  });
});
