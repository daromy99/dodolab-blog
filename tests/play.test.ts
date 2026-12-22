import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PLAY_EXPERIMENTS, PLAY_STATUSES, PLAY_TAGLINE } from '../src/lib/play';
import { NAV_LINKS } from '../src/lib/site';

const ROOT = process.cwd();

describe('Play · 실험실 데이터', () => {
  it('실험은 3개이고 표시 번호가 01부터 이어진다', () => {
    expect(PLAY_EXPERIMENTS).toHaveLength(3);
    expect(PLAY_EXPERIMENTS.map((p) => p.no)).toEqual(['01', '02', '03']);
  });

  it('모든 실험에 이모지·이름·상태·한 줄 소개·설명·태그가 있다', () => {
    for (const p of PLAY_EXPERIMENTS) {
      expect(p.emoji.trim().length, `${p.name} emoji`).toBeGreaterThan(0);
      expect(p.name.trim().length, `${p.name} name`).toBeGreaterThan(2);
      expect(PLAY_STATUSES, `${p.name} status`).toContain(p.status);
      expect(p.pitch.trim().length, `${p.name} pitch`).toBeGreaterThan(5);
      expect(p.description.trim().length, `${p.name} description`).toBeGreaterThan(30);
      expect(p.tags.length, `${p.name} tags`).toBeGreaterThan(0);
    }
  });

  it('아직 공개되지 않은 게임 주소를 링크로 걸지 않는다', () => {
    for (const p of PLAY_EXPERIMENTS) expect('href' in p, `${p.name} href`).toBe(false);
  });

  it('한 줄 소개는 실험실 문구를 그대로 담는다', () => {
    expect(PLAY_TAGLINE).toContain('가벼운 웹 실험실');
  });

  it('상단 메뉴에 Play 입구가 있다', () => {
    expect(NAV_LINKS.some((l) => l.href === '/play')).toBe(true);
  });

  it('홈은 기존 도구 카드·블로그를 유지하고 Play 배너를 아래쪽에 둔다', () => {
    const home = readFileSync(join(ROOT, 'src/pages/index.astro'), 'utf8');
    expect(home).toContain('<ServicePick');
    expect(home).toContain('최근에 쓴 글');
    expect(home).toContain('<PlayBanner />');
    // 배너는 최신 글 다음, 무료 범위 앞에 온다 — 첫 화면(히어로·서비스)은 건드리지 않는다.
    expect(home.indexOf('<PlayBanner />')).toBeGreaterThan(home.indexOf('최근에 쓴 글'));
    expect(home.indexOf('<PlayBanner />')).toBeLessThan(home.indexOf('서비스마다 어디까지 무료인가'));
  });
});

describe('/play 페이지', () => {
  const page = readFileSync(join(ROOT, 'src/pages/play/index.astro'), 'utf8');

  it('표(<table>)를 쓰지 않는다', () => {
    expect(page).not.toMatch(/<table\b/);
  });

  it('내부 이슈 번호나 비공개 저장소 이름을 노출하지 않는다', () => {
    expect(page).not.toMatch(/#\d{2,4}\b/);
    expect(page).not.toMatch(/dodonext-hq|dodonext-ops|chat-worldcup/);
  });

  it('라인업 데이터를 그대로 그린다', () => {
    expect(page).toContain('PLAY_EXPERIMENTS');
    expect(page).toContain('PLAY_DESCRIPTION');
  });
});
