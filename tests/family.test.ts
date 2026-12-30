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

  it('가로 마퀴 CSS 는 마우스 호버·키보드 포커스에만 멈추고, 손으로 밀 수 있고, prefers-reduced-motion 을 지킨다', () => {
    const css = read('src/styles/global.css');
    expect(css).toContain('@keyframes family-marquee');
    expect(css).toContain('animation: family-marquee');
    // 터치 탭 뒤에는 :hover·:focus-within 이 남으므로, 멈춤은 마우스 호버·키보드 포커스에만 건다
    const pause = css.match(/@media \(hover: hover\) and \(pointer: fine\) \{[\s\S]*?\n\s*\}\n\s*\}/)?.[0] ?? '';
    expect(pause).toContain('.family-strip:hover .family-strip__group');
    expect(pause).toContain('.family-strip:has(:focus-visible) .family-strip__group');
    expect(pause.match(/animation-play-state: paused/g)).toHaveLength(2);
    expect(css.match(/animation-play-state: paused/g)).toHaveLength(2);
    expect(css).not.toContain('.family-strip:focus-within');
    // 손가락으로 옆으로 밀 수 있고(스크롤바는 숨김), 스크롤 범위는 흐름과 무관하게 고정된다
    expect(css).toContain('overflow-x: auto;');
    expect(css).toContain('scrollbar-width: none;');
    expect(css).toContain('::-webkit-scrollbar');
    expect(css).toContain('overflow: clip;');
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

  it('브랜드 아이콘 6종은 디자인 정본의 48×48 스쿼클 심볼과 그라데이션을 그대로 쓴다', () => {
    const marquee = read('src/components/FamilyMarquee.astro');
    const iconComp = read('src/components/ServiceIcon.astro');
    // 6개 심볼 + 8개 그라데이션을 한 벌만 정의하고 전부 dn-brand- 접두사로 충돌을 막는다
    for (const name of ['benefit', 'recipe', 'card', 'read', 'pocket', 'play']) {
      expect(marquee, name).toContain(`<symbol id="dn-brand-ico-${name}" viewBox="0 0 48 48">`);
    }
    for (const g of ['benefit', 'recipe', 'card', 'read', 'pocket', 'coral', 'play', 'shine']) {
      expect(marquee, g).toContain(`<linearGradient id="dn-brand-g-${g}"`);
    }
    expect(marquee.match(/<symbol /g)).toHaveLength(6);
    expect(marquee.match(/<linearGradient /g)).toHaveLength(8);
    // 정본 색상(스톱 컬러) 유지
    for (const hex of [
      '#3B82F6',
      '#1D4ED8',
      '#FBBF24',
      '#EA580C',
      '#10B981',
      '#047857',
      '#6366F1',
      '#0284C7',
      '#1E293B',
      '#0F172A',
      '#FB7185',
      '#E11D48',
      '#A78BFA',
      '#6D28D9',
    ]) {
      expect(marquee, hex).toContain(hex);
    }
    // ServiceIcon 은 6개 아이콘 모두 심볼 ID 로 연결하고, brand 변형만 <use> 로 그린다
    for (const sym of [
      'dn-brand-ico-benefit',
      'dn-brand-ico-recipe',
      'dn-brand-ico-card',
      'dn-brand-ico-read',
      'dn-brand-ico-pocket',
      'dn-brand-ico-play',
    ]) {
      expect(iconComp, sym).toContain(sym);
    }
    expect(iconComp).toContain("variant === 'brand'");
    expect(iconComp).toContain("variant === 'line'");
    expect(iconComp).toContain('<use href={`#${BRAND_SYMBOL[icon]}`} />');
  });

  it('확대 카드형 마퀴: 42px 브랜드 아이콘 + 카드 칩 + 데스크톱 보조 문구', () => {
    const marquee = read('src/components/FamilyMarquee.astro');
    expect(marquee).toContain('<ServiceIcon icon={item.icon} size={42} variant="brand" />');
    expect(marquee).toContain('마우스를 올리면 멈춰요');
    expect(marquee).toContain('Hover to pause');
    const css = read('src/styles/global.css');
    // 카드 칩 스펙
    expect(css).toContain('background: #FFFFFF;');
    expect(css).toContain('border: 1px solid #E2E8F0;');
    expect(css).toContain('border-radius: 14px;');
    expect(css).toContain('padding: 10px 16px 10px 10px;');
    expect(css).toContain('border-radius: 16px;');
    // 42×42 아이콘
    expect(css).toContain('width: 42px;');
    expect(css).toContain('height: 42px;');
    // 호버 시 살짝 뜨고
    expect(css).toContain('transform: translateY(-2px);');
    // 보조 문구는 모바일에서 숨긴다
    expect(css).toMatch(/@media \(max-width: 640px\)[\s\S]*?\.family-strip__hint \{\s*display: none;/);
  });

  it('공용 defs 는 페이지당 한 번만 두고, 모든 ID 는 dn-brand- 접두사로 겹치지 않는다', () => {
    const marquee = read('src/components/FamilyMarquee.astro');
    expect(marquee.match(/<defs>/g)).toHaveLength(1);
    // 컴포넌트 안의 <svg> 는 defs 상자 하나뿐 — 칩 아이콘 SVG 는 ServiceIcon 이 그린다
    expect(marquee.match(/<svg /g)).toHaveLength(1);
    const ids = [...marquee.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThanOrEqual(14);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id.startsWith('dn-brand-'), id).toBe(true);
  });
});
