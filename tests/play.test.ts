import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { PLAY_DESCRIPTION, PLAY_EXPERIMENTS, PLAY_STATUSES, PLAY_TAGLINE } from '../src/lib/play';
import { PLAY_RANK_URL, parsePlayRankFeed } from '../src/lib/play-rank';
import { NAV_LINKS } from '../src/lib/site';

const ROOT = process.cwd();

/** 기본 추천 순서 — 통계가 없거나 동점일 때의 순서이자 카드의 안정 키(id) 목록. */
const DEFAULT_ORDER = ['wrapped', '10s', 'robovac', 'worldcup', 'mood', 'battle60', 'monster', 'codeword'];
const NAMES: Record<string, string> = {
  wrapped: '2026 우리 카톡방 결산',
  '10s': '정확히 10.000초',
  robovac: '로봇청소기 구조대',
  worldcup: '우리 단톡방 성향 월드컵',
  mood: '감정카드',
  battle60: '오늘의 60초 기록 배틀',
  monster: 'AI 괴물 연구소',
  codeword: '우리만의 암구호',
};
const HREFS: Record<string, string> = {
  wrapped: '/play/wrapped/',
  '10s': '/play/10s/',
  robovac: '/play/robovac/',
  worldcup: '/play/worldcup/',
  mood: '/play/mood/',
  battle60: '/play/battle60/',
  monster: '/play/monster/',
  codeword: '/play/codeword/',
};
const IMAGES: Record<string, string> = {
  wrapped: '/images/play/wrapped.webp',
  '10s': '/images/play/exact10s.webp',
  robovac: '/images/play/robovac.webp',
  worldcup: '/images/play/worldcup.webp',
  mood: '/images/play/mood.webp',
  battle60: '/images/play/battle60.webp',
  monster: '/images/play/monster.webp',
  codeword: '/images/play/codeword.webp',
};

/** webp 헤더에서 가로·세로 크기를 읽는다(VP8 / VP8L / VP8X). */
function webpSize(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 30) return null;
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
  if (chunk === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  if (chunk === 'VP8L') {
    const bits = buf.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  return null;
}

describe('Play · 실험실 데이터', () => {
  it('실험은 8개이고 기본 추천 순서(id)가 정해져 있다', () => {
    expect(PLAY_EXPERIMENTS).toHaveLength(8);
    expect(PLAY_EXPERIMENTS.map((p) => p.id)).toEqual(DEFAULT_ORDER);
    expect(new Set(PLAY_EXPERIMENTS.map((p) => p.id)).size).toBe(8);
  });

  it('고정 번호(01~08) 배지는 없앴고, 짧은 배지만 단다 — 시즌 · 인기 · NEW', () => {
    for (const p of PLAY_EXPERIMENTS) expect('no' in p, `${p.name} no 제거`).toBe(false);
    const badges = Object.fromEntries(PLAY_EXPERIMENTS.filter((p) => p.badge).map((p) => [p.id, p.badge]));
    expect(badges).toEqual({ wrapped: '시즌', '10s': '인기', mood: 'NEW' });
    for (const p of PLAY_EXPERIMENTS) if (p.badge) expect(p.badge.length, `${p.name} badge 길이`).toBeLessThanOrEqual(4);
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

  it('모든 실험의 스크린샷 webp 가 public 에 실제로 있고 800×500 이며 가볍다(150KB 미만)', () => {
    for (const p of PLAY_EXPERIMENTS) {
      const file = join(ROOT, 'public', p.image);
      expect(existsSync(file), `${p.image} 파일`).toBe(true);
      const buf = readFileSync(file);
      const kb = buf.length / 1024;
      expect(kb, `${p.image} 용량 ${kb.toFixed(1)}KB`).toBeLessThan(150);
      expect(webpSize(buf), `${p.image} webp 헤더`).toEqual({ width: 800, height: 500 });
    }
  });

  it('8종이 모두 열려 있고 이름·주소·이미지가 기본 순서와 맞다', () => {
    for (const p of PLAY_EXPERIMENTS) {
      expect(p.name, `${p.id} name`).toBe(NAMES[p.id]);
      expect(p.status, `${p.id} status`).toBe('열림');
      expect(p.href, `${p.id} href`).toBe(HREFS[p.id]);
      expect(p.image, `${p.id} image`).toBe(IMAGES[p.id]);
    }
  });

  it('새 감정카드 카드는 /play/mood/ 로 연결하고 132개 감정 단어를 소개한다', () => {
    const mood = PLAY_EXPERIMENTS.find((p) => p.id === 'mood')!;
    expect(mood.name).toBe('감정카드');
    expect(mood.href).toBe('/play/mood/');
    expect(mood.image).toBe('/images/play/mood.webp');
    expect(mood.badge).toBe('NEW');
    expect(mood.description).toContain('132');
    expect(mood.description).toContain('달력');
  });

  it('괴물 연구소 설명은 라이브 v2(도전장·3턴 자동 대결)를 담고 낡은 가위바위보 표현이 없다', () => {
    const monster = PLAY_EXPERIMENTS.find((p) => p.id === 'monster')!;
    expect(monster.description).not.toContain('가위바위보');
    expect(monster.description).toContain('도전장');
    expect(monster.description).toContain('3턴 자동 대결');
  });

  it('실험 8종 모두 링크가 있고 상태는 열림이다', () => {
    const linked = PLAY_EXPERIMENTS.filter((p) => 'href' in p);
    expect(linked.map((p) => p.id)).toEqual(DEFAULT_ORDER);
    expect(linked.every((p) => p.status === '열림')).toBe(true);
  });

  it('실험 페이지 HTML 이 public/play 아래에 실제로 있다 — wrapped 는 Android 내보내기 방법 2가지를 담은 최신본', () => {
    for (const dir of ['wrapped', '10s']) {
      const file = join(ROOT, 'public/play', dir, 'index.html');
      expect(existsSync(file), `public/play/${dir}/index.html 파일`).toBe(true);
      expect(statSync(file).size, `public/play/${dir}/index.html 크기`).toBeGreaterThan(10_000);
    }
    const wrapped = readFileSync(join(ROOT, 'public/play/wrapped/index.html'), 'utf8');
    expect(wrapped).toContain('내보내기 방법 2가지');
    expect(wrapped).toContain('기기 저장');
    expect(wrapped).toContain('텍스트 메시지만 보내기');
  });

  it('한 줄 소개와 description 은 실험실 문구·8종 이름을 담는다', () => {
    expect(PLAY_TAGLINE).toContain('가벼운 웹 실험실');
    for (const name of Object.values(NAMES)) expect(PLAY_DESCRIPTION, `${name} in PLAY_DESCRIPTION`).toContain(name);
    expect(PLAY_DESCRIPTION).toContain('여덟 가지');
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

describe('/play 인기 피드 자리 (가짜 숫자 없음)', () => {
  const feedFile = join(ROOT, 'public', PLAY_RANK_URL);

  it('피드 주소는 같은 출처 /play/rank.json 이고 public 에 파일이 있다', () => {
    expect(PLAY_RANK_URL).toBe('/play/rank.json');
    expect(existsSync(feedFile)).toBe(true);
  });

  it('플레이스홀더 피드는 counts 가 비어 있다 — 지어낸 인기 숫자를 넣지 않는다', () => {
    const parsed = JSON.parse(readFileSync(feedFile, 'utf8'));
    expect(parsed.counts).toEqual({});
    expect(parsed.source).toBeNull();
    expect(parsed.updatedAt).toBeNull();
    expect(parsed.collect).toBeNull();
    // 소터가 그대로 받아들이고, 순서는 기본 추천 순 그대로다.
    const feed = parsePlayRankFeed(parsed);
    expect(feed).not.toBeNull();
    expect(feed!.counts).toEqual({});
    expect(Object.values(parsed.counts as Record<string, number>).some((n) => n > 0)).toBe(false);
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

  it('PC(md~)는 2열 그리드, 폰은 1열 유지 — 8종이면 4×2', () => {
    expect(page).toContain('grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-2');
    expect(page).not.toMatch(/\bsm:grid-cols-2\b/);
    expect(page).not.toMatch(/\b(lg|xl):grid-cols-/);
  });

  it('고정 번호(item.no)를 그리지 않고, 짧은 배지만 item.badge 로 단다', () => {
    expect(page).not.toContain('item.no');
    expect(page).toContain('item.badge');
  });

  it('카드마다 id·링크에 소터가 찾을 data 속성을 단다', () => {
    expect(page).toContain('data-play-grid');
    expect(page).toContain('data-play-id={item.id}');
    expect(page).toContain('data-play-link');
  });

  it('인기 피드를 읽어 자동 재정렬하는 클라이언트 소터를 싣는다', () => {
    expect(page).toContain('PLAY_RANK_URL');
    expect(page).toContain('PLAY_RANK_TIMEOUT_MS');
    expect(page).toContain('parsePlayRankFeed');
    expect(page).toContain('rankPlayIds');
    expect(page).toContain('AbortController');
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
