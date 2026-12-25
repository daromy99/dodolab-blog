import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { PLAY_EXPERIMENTS, PLAY_STATUSES, PLAY_TAGLINE } from '../src/lib/play';
import { NAV_LINKS } from '../src/lib/site';

const ROOT = process.cwd();

describe('Play · 실험실 데이터', () => {
  it('실험은 7개이고 표시 번호가 01부터 이어진다', () => {
    expect(PLAY_EXPERIMENTS).toHaveLength(7);
    expect(PLAY_EXPERIMENTS.map((p) => p.no)).toEqual(['01', '02', '03', '04', '05', '06', '07']);
  });

  it('모든 실험에 이모지·이름·상태·한 줄 소개·설명·태그·스크린샷이 있다', () => {
    for (const p of PLAY_EXPERIMENTS) {
      expect(p.emoji.trim().length, `${p.name} emoji`).toBeGreaterThan(0);
      expect(p.name.trim().length, `${p.name} name`).toBeGreaterThan(2);
      expect(PLAY_STATUSES, `${p.name} status`).toContain(p.status);
      expect(p.pitch.trim().length, `${p.name} pitch`).toBeGreaterThan(5);
      expect(p.description.trim().length, `${p.name} description`).toBeGreaterThan(30);
      expect(p.tags.length, `${p.name} tags`).toBeGreaterThan(0);
      expect(p.image, `${p.name} image`).toMatch(/^\/images\/play\/[a-z0-9-]+\.webp$/);
      expect(p.imageAlt.trim().length, `${p.name} imageAlt`).toBeGreaterThan(10);
    }
  });

  it('모든 실험의 스크린샷 webp 가 public 에 실제로 있고 가볍다(150KB 미만)', () => {
    for (const p of PLAY_EXPERIMENTS) {
      const file = join(ROOT, 'public', p.image);
      expect(existsSync(file), `${p.image} 파일`).toBe(true);
      const kb = statSync(file).size / 1024;
      expect(kb, `${p.image} 용량 ${kb.toFixed(1)}KB`).toBeLessThan(150);
    }
  });

  it('02 괴물 연구소 설명은 라이브 v2(도전장·3턴 자동 대결)를 담고 낡은 가위바위보 표현이 없다', () => {
    const second = PLAY_EXPERIMENTS.find((p) => p.no === '02')!;
    expect(second.description).not.toContain('가위바위보');
    expect(second.description).toContain('도전장');
    expect(second.description).toContain('3턴 자동 대결');
  });

  it('01 성향 월드컵·02 괴물 연구소·03 60초 기록 배틀·04 우리만의 암구호·05 로봇청소기 구조대·06 카톡방 결산·07 정확히 10.000초가 모두 열려 있고 각 주소로 연결한다', () => {
    const [first, second, third, fourth, fifth, sixth, seventh] = PLAY_EXPERIMENTS;
    expect(first.no).toBe('01');
    expect(first.name).toBe('우리 단톡방 성향 월드컵');
    expect(first.status).toBe('열림');
    expect(first.href).toBe('/play/worldcup/');
    expect(second.no).toBe('02');
    expect(second.name).toBe('AI 괴물 연구소');
    expect(second.status).toBe('열림');
    expect(second.href).toBe('/play/monster/');
    expect(third.no).toBe('03');
    expect(third.name).toBe('오늘의 60초 기록 배틀');
    expect(third.status).toBe('열림');
    expect(third.href).toBe('/play/battle60/');
    expect(fourth.no).toBe('04');
    expect(fourth.name).toBe('우리만의 암구호');
    expect(fourth.status).toBe('열림');
    expect(fourth.href).toBe('/play/codeword/');
    expect(fifth.no).toBe('05');
    expect(fifth.name).toBe('로봇청소기 구조대');
    expect(fifth.status).toBe('열림');
    expect(fifth.href).toBe('/play/robovac/');
    expect(sixth.no).toBe('06');
    expect(sixth.name).toBe('2026 우리 카톡방 결산');
    expect(sixth.status).toBe('열림');
    expect(sixth.href).toBe('/play/wrapped/');
    expect(sixth.image).toBe('/images/play/wrapped.webp');
    expect(seventh.no).toBe('07');
    expect(seventh.name).toBe('정확히 10.000초');
    expect(seventh.status).toBe('열림');
    expect(seventh.href).toBe('/play/10s/');
    expect(seventh.image).toBe('/images/play/exact10s.webp');
  });

  it('06·07 실험 페이지 HTML 이 public/play 아래에 실제로 있다', () => {
    for (const dir of ['wrapped', '10s']) {
      const file = join(ROOT, 'public/play', dir, 'index.html');
      expect(existsSync(file), `public/play/${dir}/index.html 파일`).toBe(true);
      expect(statSync(file).size, `public/play/${dir}/index.html 크기`).toBeGreaterThan(10_000);
    }
  });

  it('실험 일곱 가지 모두 링크가 있고 상태는 열림이다', () => {
    const linked = PLAY_EXPERIMENTS.filter((p) => 'href' in p);
    expect(linked.map((p) => p.no)).toEqual(['01', '02', '03', '04', '05', '06', '07']);
    expect(linked.every((p) => p.status === '열림')).toBe(true);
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

  it('열린 실험 카드에만 플레이 링크를 단다', () => {
    expect(page).toContain('item.href');
    expect(page).toContain('플레이하기');
    expect(page).not.toMatch(/href="\/play\/worldcup\/"/); // 주소는 play.ts 데이터 한 곳에서만 관리
  });

  it('카드 위쪽에 가로형(16:10) 스크린샷을 크게 깐다', () => {
    expect(page).toContain('aspect-[16/10]');
    expect(page).toContain('object-cover');
    expect(page).toContain('src={item.image}');
    expect(page).toContain('alt={item.imageAlt}');
    expect(page).toContain('item.image');
  });

  it('열린 실험은 준비 중이라고 쓰지 않는다', () => {
    expect(page).toContain('실험실 라인업');
    expect(page).toContain("PLAY_EXPERIMENTS.map((item) => `「${item.name}」`).join(', ')");
    expect(page).not.toContain('지금은 아직 누를 수 있는 게임이 없어요');
    expect(page).not.toContain('준비 중인 실험');
  });
});

describe('홈 Play 배너', () => {
  const banner = readFileSync(join(ROOT, 'src/components/PlayBanner.astro'), 'utf8');

  it('실험 상태 칩을 데이터에서 그리고, 열린 실험을 강조한다', () => {
    expect(banner).toContain('PLAY_EXPERIMENTS');
    expect(banner).toContain('item.status');
    expect(banner).toContain('item.href');
  });

  it('링크 안에 또 링크를 넣지 않는다', () => {
    expect(banner.match(/<a\b/g)).toHaveLength(1);
    expect(banner).not.toContain('<a href={item.href}');
  });
});
