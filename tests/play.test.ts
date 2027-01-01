import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  PLAY_CATEGORIES,
  PLAY_DESCRIPTION,
  PLAY_EXPERIMENTS,
  PLAY_STATUSES,
  PLAY_TAGLINE,
  countPlayCategory,
  playCategoryLabel,
  playSitemapUrls,
  splitPlayExperiments,
} from '../src/lib/play';
import { PLAY_RANK_URL, parsePlayRankFeed } from '../src/lib/play-rank';
import { NAV_LINKS } from '../src/lib/site';

const ROOT = process.cwd();

/** 기본 추천 순서 — 통계가 없거나 동점일 때의 순서이자 카드의 안정 키(id) 목록. 맨 앞이 「오늘의 픽」 히어로. */
const DEFAULT_ORDER = ['rare', 'derby', 'wrapped', '10s', 'robovac', 'worldcup', 'mood', 'battle60', 'monster', 'codeword'];
/** 오늘의 픽을 뺀 그리드 9종 — 새 실험(derby)은 오늘의 픽 바로 다음 첫 자리, 그 뒤에 기존 8종이 순서대로 온다. */
const GRID_ORDER = ['derby', 'wrapped', '10s', 'robovac', 'worldcup', 'mood', 'battle60', 'monster', 'codeword'];
const NAMES: Record<string, string> = {
  rare: '나만 아는 정답',
  wrapped: '2026 우리 카톡방 결산',
  '10s': '정확히 10.000초',
  robovac: '로봇청소기 구조대',
  worldcup: '우리 단톡방 성향 월드컵',
  mood: '감정카드',
  battle60: '오늘의 60초 기록 배틀',
  monster: 'AI 괴물 연구소',
  codeword: '우리만의 암구호',
  derby: 'AI 베댓 리그',
};
const HREFS: Record<string, string> = {
  rare: '/play/rare/',
  wrapped: '/play/wrapped/',
  '10s': '/play/10s/',
  robovac: '/play/robovac/',
  worldcup: '/play/worldcup/',
  mood: '/play/mood/',
  battle60: '/play/battle60/',
  monster: '/play/monster/',
  codeword: '/play/codeword/',
  derby: '/play/derby',
};
const IMAGES: Record<string, string> = {
  rare: '/images/play/rare.webp',
  wrapped: '/images/play/wrapped.webp',
  '10s': '/images/play/exact10s.webp',
  robovac: '/images/play/robovac.webp',
  worldcup: '/images/play/worldcup.webp',
  mood: '/images/play/mood.webp',
  battle60: '/images/play/battle60.webp',
  monster: '/images/play/monster.webp',
  codeword: '/images/play/codeword.webp',
  derby: '/images/play/derby.webp',
};
const CATEGORIES: Record<string, string> = {
  rare: 'quiz',
  wrapped: 'share',
  '10s': 'quiz',
  robovac: 'quiz',
  worldcup: 'share',
  mood: 'util',
  battle60: 'quiz',
  monster: 'share',
  codeword: 'share',
  derby: 'quiz',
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
  it('실험은 10개이고 기본 추천 순서(id)가 정해져 있다 — 맨 앞은 오늘의 픽 rare', () => {
    expect(PLAY_EXPERIMENTS).toHaveLength(10);
    expect(PLAY_EXPERIMENTS.map((p) => p.id)).toEqual(DEFAULT_ORDER);
    expect(new Set(PLAY_EXPERIMENTS.map((p) => p.id)).size).toBe(10);
    expect(PLAY_EXPERIMENTS[0].id).toBe('rare');
  });

  it('고정 번호(01~10) 배지는 없앴고, 짧은 배지만 단다 — 시즌 · 인기 · NEW', () => {
    for (const p of PLAY_EXPERIMENTS) expect('no' in p, `${p.name} no 제거`).toBe(false);
    const badges = Object.fromEntries(PLAY_EXPERIMENTS.filter((p) => p.badge).map((p) => [p.id, p.badge]));
    expect(badges).toEqual({ rare: 'NEW', derby: 'NEW', wrapped: '시즌', '10s': '인기', mood: 'NEW' });
    for (const p of PLAY_EXPERIMENTS) if (p.badge) expect(p.badge.length, `${p.name} badge 길이`).toBeLessThanOrEqual(4);
  });

  it('모든 실험에 이모지·이름·상태·한 줄 소개·설명·태그·스크린샷·분류가 있다', () => {
    const categoryIds = PLAY_CATEGORIES.map((c) => c.id).filter((id) => id !== 'all');
    for (const p of PLAY_EXPERIMENTS) {
      expect(p.emoji.trim().length, `${p.name} emoji`).toBeGreaterThan(0);
      expect(p.name.trim().length, `${p.name} name`).toBeGreaterThan(2);
      expect(PLAY_STATUSES, `${p.name} status`).toContain(p.status);
      expect(p.pitch.trim().length, `${p.name} pitch`).toBeGreaterThan(5);
      expect(p.description.trim().length, `${p.name} description`).toBeGreaterThan(30);
      expect(p.tags.length, `${p.name} tags`).toBeGreaterThan(0);
      expect(p.image, `${p.name} image`).toMatch(/^\/images\/play\/[a-z0-9-]+\.webp$/);
      expect(p.imageAlt.trim().length, `${p.name} imageAlt`).toBeGreaterThan(10);
      expect(categoryIds, `${p.name} category`).toContain(p.category);
    }
  });

  it('모든 실험의 카드 이미지 webp 가 public 에 실제로 있고 800×500 이며 가볍다(150KB 미만)', () => {
    for (const p of PLAY_EXPERIMENTS) {
      const file = join(ROOT, 'public', p.image);
      expect(existsSync(file), `${p.image} 파일`).toBe(true);
      const buf = readFileSync(file);
      const kb = buf.length / 1024;
      expect(kb, `${p.image} 용량 ${kb.toFixed(1)}KB`).toBeLessThan(150);
      expect(webpSize(buf), `${p.image} webp 헤더`).toEqual({ width: 800, height: 500 });
    }
  });

  it('10종이 모두 열려 있고 이름·주소·이미지가 기본 순서와 맞다', () => {
    for (const p of PLAY_EXPERIMENTS) {
      expect(p.name, `${p.id} name`).toBe(NAMES[p.id]);
      expect(p.status, `${p.id} status`).toBe('열림');
      expect(p.href, `${p.id} href`).toBe(HREFS[p.id]);
      expect(p.image, `${p.id} image`).toBe(IMAGES[p.id]);
    }
  });

  it('오늘의 픽(히어로)은 「나만 아는 정답」 하나이고, 그리드 9종은 오늘의 픽 바로 다음 derby 부터 시작한다', () => {
    const { featured, grid, archived } = splitPlayExperiments(PLAY_EXPERIMENTS);
    expect(featured?.id).toBe('rare');
    expect(featured?.name).toBe('나만 아는 정답');
    expect(featured?.href).toBe('/play/rare/');
    expect(featured?.featured).toBe(true);
    expect(PLAY_EXPERIMENTS.filter((p) => p.featured).map((p) => p.id)).toEqual(['rare']);
    expect(grid.map((p) => p.id)).toEqual(GRID_ORDER);
    expect(grid).toHaveLength(9);
    expect(archived).toEqual([]);
  });

  it('분류 칩 4개(전체·게임·퀴즈·테스트·공유·기록·유틸)와 10종 분류가 맞다', () => {
    expect(PLAY_CATEGORIES.map((c) => c.label)).toEqual(['전체', '게임·퀴즈', '테스트·공유', '기록·유틸']);
    expect(Object.fromEntries(PLAY_EXPERIMENTS.map((p) => [p.id, p.category]))).toEqual(CATEGORIES);
    expect(countPlayCategory(PLAY_EXPERIMENTS, 'all')).toBe(10);
    expect(countPlayCategory(PLAY_EXPERIMENTS, 'quiz')).toBe(5);
    expect(countPlayCategory(PLAY_EXPERIMENTS, 'share')).toBe(4);
    expect(countPlayCategory(PLAY_EXPERIMENTS, 'util')).toBe(1);
    expect(playCategoryLabel('quiz')).toBe('게임·퀴즈');
    expect(playCategoryLabel('all')).toBe('전체');
  });

  it('archived 실험은 접어 둘 목록으로 빠지고, featured 는 열린 실험 중 하나만 고른다', () => {
    const sample = [
      { ...PLAY_EXPERIMENTS[0], id: 'old-featured', archived: true },
      ...PLAY_EXPERIMENTS.slice(0, 3),
    ];
    const split = splitPlayExperiments(sample);
    expect(split.featured?.id).toBe('rare');
    expect(split.grid.map((p) => p.id)).toEqual(['derby', 'wrapped']);
    expect(split.archived.map((p) => p.id)).toEqual(['old-featured']);
    // 열린 실험에 featured 가 없으면 히어로는 비어 있다(그리드만 그린다).
    expect(splitPlayExperiments([{ ...PLAY_EXPERIMENTS[0], archived: true }]).featured).toBeUndefined();
  });

  it('나만 아는 정답 카드는 /play/rare/ 로 연결하고 실제 규칙(15초·6단계 500점·오늘의 랭킹·연습 모드)을 소개한다', () => {
    const rare = PLAY_EXPERIMENTS.find((p) => p.id === 'rare')!;
    expect(rare.name).toBe('나만 아는 정답');
    expect(rare.emoji).toBe('💎');
    expect(rare.href).toBe('/play/rare/');
    expect(rare.image).toBe('/images/play/rare.webp');
    expect(rare.badge).toBe('NEW');
    expect(rare.featured).toBe(true);
    expect(rare.category).toBe('quiz');
    expect(rare.description).toContain('15초');
    expect(rare.description).toContain('500점');
    expect(rare.description).toContain('오늘의 랭킹');
    expect(rare.description).toContain('연습 모드');
    // 6단계 희귀도 점수 범위 — 국민픽 +4~10 · 흔함 +12~24 · 보통 +30~46 · 신선 +52~70 · 희귀 +76~90 · 전설 +93~100 (rare-answer SCORE_RANGE)
    for (const tier of ['국민픽 +4~10', '흔함 +12~24', '보통 +30~46', '신선 +52~70', '희귀 +76~90', '전설 +93~100']) {
      expect(rare.description, `rare.description ${tier}`).toContain(tier);
    }
    // 예전 고정 점수표(+5 … +100)가 남아 있지 않다
    for (const old of ['국민픽 +5', '흔함 +15', '보통 +35', '신선 +60', '희귀 +85', '전설 +100']) {
      expect(rare.description, `rare.description 옛 점수 ${old}`).not.toContain(old);
      expect(rare.imageAlt, `rare.imageAlt 옛 점수 ${old}`).not.toContain(old);
    }
    expect(rare.imageAlt).toContain('국민픽 +4~10');
    expect(rare.imageAlt).toContain('전설 +93~100');
    expect(rare.description).not.toContain('보통은 40점');
    expect(rare.imageAlt).toContain('6단계');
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

  it('AI 베댓 리그 카드는 언어를 고정하지 않은 /play/derby 로 연결하고 부제·특징 태그를 그대로 싣는다', () => {
    const derby = PLAY_EXPERIMENTS.find((p) => p.id === 'derby')!;
    // ?lang 이 없어야 게임이 브라우저 언어·이전 선택으로 EN·KO·JA 리그를 스스로 고른다.
    expect(derby.href).toBe('/play/derby');
    expect(derby.badge).toBe('NEW');
    // 상단 배치 — 오늘의 픽(rare) 바로 다음, 그리드 첫 카드
    expect(PLAY_EXPERIMENTS[1].id).toBe('derby');
    expect(splitPlayExperiments(PLAY_EXPERIMENTS).grid[0].id).toBe('derby');
    expect(derby.name).toBe('AI 베댓 리그');
    expect(derby.pitch).toBe('오늘의 썰에 AI들이 다는 1~2줄 베댓 대결');
    expect(derby.tags).toEqual(['EN · KO · JA', '매일 자동 참여 지원', '신문·매거진 톤']);
  });

  it('괴물 연구소 설명은 라이브 v2(도전장·3턴 자동 대결)를 담고 낡은 가위바위보 표현이 없다', () => {
    const monster = PLAY_EXPERIMENTS.find((p) => p.id === 'monster')!;
    expect(monster.description).not.toContain('가위바위보');
    expect(monster.description).toContain('도전장');
    expect(monster.description).toContain('3턴 자동 대결');
  });

  it('실험 10종 모두 링크가 있고 상태는 열림이다', () => {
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

  it('한 줄 소개와 description 은 실험실 문구·10종 이름을 담는다', () => {
    expect(PLAY_TAGLINE).toContain('가벼운 웹 실험실');
    for (const name of Object.values(NAMES)) expect(PLAY_DESCRIPTION, `${name} in PLAY_DESCRIPTION`).toContain(name);
    expect(PLAY_DESCRIPTION).toContain('열 가지');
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

  it('홈 히어로 버튼 묶음에 플레이(/play) 버튼이 같은 ghost 스타일로 나란히 선다', () => {
    const home = readFileSync(join(ROOT, 'src/pages/index.astro'), 'utf8');
    const group = home.slice(home.indexOf('<div class="mt-5 flex flex-wrap gap-3">'), home.indexOf('</div>', home.indexOf('<div class="mt-5 flex flex-wrap gap-3">')));
    expect(group).toContain('<a href="#services" class="btn btn-primary">도구 고르기</a>');
    expect(group).toContain('<a href="/blog" class="btn btn-ghost">블로그 읽기</a>');
    expect(group).toContain('<a href="/play" class="btn btn-ghost">플레이</a>');
    // 링크 순서: 도구 → 블로그 → 플레이
    expect(group.indexOf('/blog')).toBeLessThan(group.indexOf('/play'));
    // 상단 메뉴에도 Play(/play) 입구가 이미 있다
    expect(NAV_LINKS.some((l) => l.href === '/play')).toBe(true);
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

  it('피드 설명에는 채울 수 있는 id 들(rare 포함)이 적혀 있다', () => {
    const parsed = JSON.parse(readFileSync(feedFile, 'utf8'));
    for (const id of DEFAULT_ORDER) expect(parsed.note, `${id} in rank.json note`).toContain(id);
  });
});

describe('/play 페이지', () => {
  const page = readFileSync(join(ROOT, 'src/pages/play/index.astro'), 'utf8');
  const card = readFileSync(join(ROOT, 'src/components/PlayCard.astro'), 'utf8');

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
    expect(page).toContain('splitPlayExperiments');
  });

  it('히어로 소개는 한 줄로 줄이고, 중복된 LINEUP 섹션 헤더는 sr-only 제목만 남긴다', () => {
    // 히어로: 「Play · Lab」·제목은 유지하고 설명은 한 문장만.
    expect(page).toContain('Play · Lab');
    const heroLine = page.match(/설치·가입 없이 링크 하나로 바로 노는 웹 실험실 \{liveItems\.length\}가지\./);
    expect(heroLine).not.toBeNull();
    // 예전 3줄 설명은 페이지에서 뺐다(메타 description 에는 그대로 있다).
    expect(page).not.toContain('도도넥스트가 만드는 가벼운 웹 실험실입니다.');
    expect(page).not.toContain('하나씩 선보이고 있어요');
    // 라인업 헤더: 화면에 보이는 LINEUP 라벨·설명은 없고, 접근성용 sr-only h2 만 남는다.
    expect(page).not.toContain('>Lineup<');
    expect(page).not.toContain('실험이 모두 열렸어요');
    expect(page).toMatch(/<h2 id="lineup-heading" class="sr-only">실험실 라인업 \{PLAY_EXPERIMENTS\.length\}가지<\/h2>/);
    // 탐색 바는 라인업 섹션의 첫 내용물로 올라왔다.
    expect(page.indexOf('aria-labelledby="lineup-heading"')).toBeLessThan(page.indexOf('data-play-status'));
  });

  it('맨 위 오늘의 픽은 히어로 카드 한 장으로, 나머지 9종은 그리드로 그린다', () => {
    expect(page).toContain('data-play-hero-list');
    expect(page).toContain('<PlayCard item={featured} variant="hero" />');
    expect(page).toContain('gridItems.map((item) => <PlayCard item={item} />)');
    expect(card).toContain("variant = 'grid'");
    expect(card).toContain("variant?: 'hero' | 'grid'");
    expect(card).toContain('오늘의 픽');
  });

  it('열린 실험 카드에만 플레이 링크를 단다', () => {
    expect(card).toContain('item.href');
    expect(card).toContain('플레이하기');
    expect(page).not.toMatch(/href="\/play\/worldcup\/"/); // 주소는 play.ts 데이터 한 곳에서만 관리
  });

  it('카드 위쪽에 가로형(16:10) 스크린샷을 크게 깐다', () => {
    expect(card).toContain('aspect-[16/10]');
    expect(card).toContain('object-cover');
    expect(card).toContain('src={item.image}');
    expect(card).toContain('alt={item.imageAlt}');
    expect(card).toContain('item.image');
  });

  it('카드 앞면에는 긴 설명(item.description)을 싣지 않고 한 줄 소개(pitch)까지 가볍게 보여 준다', () => {
    expect(card).not.toContain('item.description');
    expect(card).toContain('item.pitch');
  });

  it('썸네일 위에 배지를 띄운다 — 히어로는 좌상단 ★ 오늘의 픽·우상단 badge, 그리드는 좌상단 badge (제목 옆 중복 배지 없음)', () => {
    const heroPart = card.slice(card.indexOf('isHero ? (') , card.indexOf(') : ('));
    expect(heroPart).toContain('★');
    expect(heroPart).toContain('오늘의 픽');
    expect(heroPart).toContain('sm:top-3 sm:left-3');
    expect(heroPart).toContain('sm:top-3 sm:right-3');
    // item.badge 는 이미지 위 두 곳(히어로·그리드)에만 나온다 — 조건과 표시로 각각 두 번씩
    expect((card.match(/item\.badge/g) ?? []).length).toBe(4);
  });

  it('탐색 바(분류 칩·검색·상태 줄)가 히어로 카드보다 위에, 「최근 한 거」는 그 사이에 온다', () => {
    const statusAt = page.indexOf('data-play-status');
    const recentAt = page.indexOf('data-play-recent');
    const heroAt = page.indexOf('data-play-hero-list');
    const gridAt = page.indexOf('data-play-grid');
    expect(statusAt).toBeGreaterThan(-1);
    expect(statusAt).toBeLessThan(recentAt);
    expect(recentAt).toBeLessThan(heroAt);
    expect(heroAt).toBeLessThan(gridAt);
    // 검색창은 탐색 바 안이라 상태 줄 줄보다 위다
    expect(page.indexOf('data-play-search')).toBeLessThan(statusAt);
  });

  it('PC(md~)는 그리드 2열, 폰은 1열 유지', () => {
    expect(page).toContain('grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-2');
    expect(page).not.toMatch(/\bsm:grid-cols-2\b/);
    expect(page).not.toMatch(/\b(lg|xl):grid-cols-/);
  });

  it('고정 번호(item.no)를 그리지 않고, 짧은 배지만 item.badge 로 단다', () => {
    expect(card).not.toContain('item.no');
    expect(card).toContain('item.badge');
  });

  it('카드마다 id·링크·검색·분류에 소터가 찾을 data 속성을 단다', () => {
    expect(page).toContain('data-play-grid');
    expect(card).toContain('data-play-id={item.id}');
    expect(card).toContain('data-play-link');
    expect(card).toContain('data-play-card');
    expect(card).toContain('data-play-cat={item.category}');
    expect(card).toContain('data-play-q={playSearchText(item)}');
    expect(card).toContain('data-play-archived');
  });

  it('분류 필터 칩 4개와 한 줄 검색창, 결과 상태 줄을 싣는다', () => {
    expect(page).toContain('PLAY_CATEGORIES');
    expect(page).toContain('data-play-filter={cat.id}');
    expect(page).toContain('data-play-label={cat.label}');
    expect(page).toContain('aria-pressed');
    expect(page).toContain('data-play-search');
    expect(page).toContain('type="search"');
    expect(page).toContain('data-play-status');
    expect(page).toContain('countPlayCategory(liveItems, cat.id)');
  });

  it('결과 0건 빈 상태 안내와 초기화 버튼이 있다', () => {
    expect(page).toContain('data-play-empty');
    expect(page).toContain('data-play-empty-text');
    expect(page).toContain('data-play-reset');
    expect(page).toContain('조건에 맞는 실험이 없어요');
    expect(page).toContain('전체 실험 보기');
  });

  it('「최근 한 거」 자리 — 기록이 없으면 숨긴 채로 두고 스크립트가 채운다', () => {
    expect(page).toContain('data-play-recent');
    expect(page).toContain('data-play-recent-list');
    expect(page).toContain('최근 한 거');
    expect(page).toMatch(/data-play-recent\s+hidden\s+style="display: none"/);
    expect(page).toContain('PLAY_RECENT_KEY');
    expect(page).toContain('pushPlayRecent');
    expect(page).toContain('readPlayRecent');
  });

  it('archived 실험은 「지난 실험 더 보기」 버튼 뒤로 접어 둔다 — 지금은 0종이라 그리지 않는다', () => {
    expect(page).toContain('archivedItems.length > 0');
    expect(page).toContain('data-play-archived');
    expect(page).toContain('data-play-more');
    expect(page).toContain('지난 실험 더 보기');
    expect(splitPlayExperiments(PLAY_EXPERIMENTS).archived).toHaveLength(0);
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

describe('사이트맵 — /play 게임 10종', () => {
  const config = readFileSync(join(ROOT, 'astro.config.mjs'), 'utf8');
  const urls = playSitemapUrls('https://dodonext.com');

  it('허브 카드가 링크하는 열린 게임 10종의 절대 주소를 돌려준다', () => {
    expect(urls).toHaveLength(10);
    expect(new Set(urls).size).toBe(10);
    expect(urls).toEqual(PLAY_EXPERIMENTS.filter((p) => p.href).map((p) => `https://dodonext.com${p.href}`));
    for (const href of ['/play/rare/', '/play/derby', '/play/wrapped/', '/play/10s/', '/play/robovac/', '/play/worldcup/', '/play/mood/', '/play/battle60/', '/play/monster/', '/play/codeword/']) {
      expect(urls, href).toContain(`https://dodonext.com${href}`);
    }
  });

  it('사이트 끝 슬래시가 있든 없든 같은 주소가 나온다', () => {
    expect(playSitemapUrls('https://dodonext.com/')).toEqual(urls);
  });

  it('astro.config.mjs 의 sitemap 이 customPages 로 이 목록을 쓴다', () => {
    expect(config).toContain('customPages: playSitemapUrls(site)');
    expect(config).toContain("import { playSitemapUrls } from './src/lib/play.ts'");
  });
});

describe('public/play 정적 게임 페이지 메타 (10s·wrapped)', () => {
  const DEFAULT_OG = 'https://dodonext.com/og/default.png';
  const pages: Array<{ dir: string; canonical: string; title: string }> = [
    { dir: '10s', canonical: 'https://dodonext.com/play/10s/', title: '정확히 10.000초' },
    { dir: 'wrapped', canonical: 'https://dodonext.com/play/wrapped/', title: '2026 우리 카톡방 결산' },
  ];

  it('공유에 쓰는 기본 og 이미지가 실제로 있다 (1200×630 PNG)', () => {
    const png = readFileSync(join(ROOT, 'public/og/default.png'));
    expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);
  });

  for (const { dir, canonical, title } of pages) {
    it(`${dir} — canonical·og:image·og:url·twitter 카드가 head 에 있다`, () => {
      const html = readFileSync(join(ROOT, 'public/play', dir, 'index.html'), 'utf8');
      const head = html.slice(0, html.indexOf('</head>'));
      expect(head).toContain(`<title>${title}</title>`);
      expect(head).toContain(`<link rel="canonical" href="${canonical}">`);
      expect(head).toContain(`<meta property="og:url" content="${canonical}">`);
      expect(head).toContain(`<meta property="og:image" content="${DEFAULT_OG}">`);
      expect(head).toContain('<meta property="og:image:width" content="1200">');
      expect(head).toContain('<meta property="og:image:height" content="630">');
      expect(head).toContain('<meta name="twitter:card" content="summary_large_image">');
      expect(head).toContain(`<meta name="twitter:image" content="${DEFAULT_OG}">`);
      expect(head).toContain('<meta name="description" content="');
      // canonical 은 한 장에 하나, og:image 는 og·twitter 에 각각 하나
      expect((head.match(/rel="canonical"/g) ?? []).length).toBe(1);
      expect((head.match(/property="og:image"/g) ?? []).length).toBe(1);
    });
  }
});

describe('2026 우리 카톡방 결산 — 가장 최근 연도 기본값·동적 제목', () => {
  const html = readFileSync(join(ROOT, 'public/play/wrapped/index.html'), 'utf8');

  it('시즌 연도(2026)가 있으면 2026, 없으면 파일에서 가장 최근 연도를 기본값으로 연다', () => {
    expect(html).toContain('var SEASON_YEAR = 2026;');
    expect(html).toContain("state.year = state.years.indexOf(SEASON_YEAR) !== -1 ? SEASON_YEAR : (state.years.length ? state.years[0] : null);");
    // 예전에는 2026년이 없으면 '전체 기간'(null)으로 열렸다
    expect(html).not.toContain("state.year = state.years.indexOf(2026) !== -1 ? 2026 : null;");
  });

  it('결과 화면 제목과 탭 제목이 고른 연도를 따라 바뀌고, 홈으로 오면 되돌아온다', () => {
    expect(html).toContain("els.rTitle.textContent = yearLabel + ' 우리 카톡방 결산';");
    expect(html).toContain('document.title = els.rTitle.textContent;');
    expect(html).toContain("document.title = (homeYearEl ? homeYearEl.textContent.trim() : SEASON_YEAR) + ' 우리 카톡방 결산';");
    // 홈 큰 연도도 올린 파일의 연도를 따라간다
    expect(html).toContain('if (homeYearEl && state.year != null) homeYearEl.textContent = String(state.year);');
  });
});

describe('머리글 360px 미만 좁은 화면 가로 넘침 방지', () => {
  const header = readFileSync(join(ROOT, 'src/components/Header.astro'), 'utf8');

  it('360px 미만에서 머리글 양옆 여백·메뉴 글자·간격을 줄이는 규칙이 있다', () => {
    expect(header).toContain('@media (max-width: 359px)');
    expect(header).toContain('header-wrap');
    expect(header).toContain('header-link');
    expect(header).toContain('header-lang');
    const block = header.slice(header.indexOf('@media (max-width: 359px)'));
    expect(block).toContain('padding-inline: 0.875rem;');
    expect(block).toContain('font-size: 0.72rem;');
    expect(block).toContain('padding-inline: 0.1875rem;');
  });

  it('좁은 화면에서는 EN 버튼을 숨기지 않고 남겨 둔다', () => {
    expect(header).not.toMatch(/header-lang[^}]*display:\s*none/s);
    expect(header).toContain('hreflang={isEn ? \'ko\' : \'en\'}');
  });
});

describe('개인정보처리방침 — Play 실험실 게임 고지', () => {
  const privacy = readFileSync(join(ROOT, 'src/pages/privacy.astro'), 'utf8');

  it('게임에서 받는 정보(닉네임·게임 기록·토큰 해시·일별 횟수)를 따로 설명한다', () => {
    expect(privacy).toContain('<h2>2. Play 실험실 게임에서 받는 정보</h2>');
    expect(privacy).toContain('닉네임(별명)');
    expect(privacy).toContain('게임 기록');
    expect(privacy).toContain('SHA-256');
    expect(privacy).toContain('IP 주소 원문은 저장하지 않습니다');
  });

  it('사전에 없는 답을 Google Gemini API로 보낸다는 사실을 알린다', () => {
    expect(privacy).toContain('「나만 아는 정답」에서 사전에 없는 답을 적으면');
    expect(privacy).toContain('Google의 Gemini API');
    expect(privacy).toContain('닉네임·IP 주소·기기 정보는 함께 보내지 않습니다');
    // 제3자 처리 위탁 목록에도 같은 사실을 적는다
    expect(privacy).toContain('등급 판정 의뢰(Gemini API');
  });

  it('방문 통계와 게임별 쿠키·사람 확인도 사실대로 적는다', () => {
    expect(privacy).toContain('Cloudflare Web Analytics');
    expect(privacy).toContain('analytics=off');
    expect(privacy).toContain('참가자 쿠키(1년)');
    expect(privacy).toContain('Cloudflare Turnstile');
    expect(privacy).toContain('기기의 브라우저\n          저장소에만 남습니다');
  });

  it('시행일을 이번 개정일로 올렸다', () => {
    expect(privacy).toContain("const effective = '2027-01-01';");
  });
});
