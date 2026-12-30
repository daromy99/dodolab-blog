import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { rules, scan } from '../scripts/content-rules.mjs';
import { SERVICES, formatUpdated } from '../src/lib/services';

const ROOT = process.cwd();
const CONTENT_DIR = join(ROOT, 'src/content/blog');
const CATEGORIES = ['ai-tools', 'benefits', 'education', 'ai-diary', 'play-lab', 'story'];

const postFiles = readdirSync(CONTENT_DIR).filter((f) => /\.(md|mdx)$/.test(f));

function frontmatter(text: string): Record<string, string> {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return {};
  const out: Record<string, string> = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([a-zA-Z]+):\s*(.*)$/);
    if (kv) out[kv[1]] = kv[2].replace(/^["']|["']$/g, '').trim();
  }
  return out;
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

describe('글 파일', () => {
  it('글이 3편 이상 있다 (시드 3편)', () => {
    expect(postFiles.length).toBeGreaterThanOrEqual(3);
  });

  it.each(postFiles)('%s — frontmatter 가 스키마를 지킨다', (file) => {
    const text = readFileSync(join(CONTENT_DIR, file), 'utf8');
    const fm = frontmatter(text);
    expect(fm.title, 'title').toBeTruthy();
    expect(fm.title.length).toBeGreaterThanOrEqual(8);
    expect(fm.title.length).toBeLessThanOrEqual(80);
    expect(fm.description, 'description').toBeTruthy();
    expect(fm.description.length).toBeGreaterThanOrEqual(50);
    expect(fm.description.length).toBeLessThanOrEqual(200);
    expect(fm.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(CATEGORIES).toContain(fm.category);
  });

  it('본문에 H1 이 없다 (제목은 frontmatter 담당)', () => {
    for (const file of postFiles) {
      const text = readFileSync(join(CONTENT_DIR, file), 'utf8');
      const body = text.replace(/^---\n[\s\S]*?\n---\n/, '');
      expect(body, file).not.toMatch(/^#\s/m);
    }
  });

  it('본문이 충분히 길다 (색인 품질 하한 800자)', () => {
    for (const file of postFiles) {
      const text = readFileSync(join(CONTENT_DIR, file), 'utf8');
      const body = text.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/\s+/g, '');
      expect(body.length, file).toBeGreaterThan(800);
    }
  });

  it('slug(파일명)가 URL 로 쓸 수 있는 형태다', () => {
    for (const file of postFiles) {
      expect(file.replace(/\.(md|mdx)$/, '')).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
  });

  it('카테고리가 3개 이상 쓰였고 모두 허용된 값이다', () => {
    const used = new Set(postFiles.map((f) => frontmatter(readFileSync(join(CONTENT_DIR, f), 'utf8')).category));
    for (const c of used) expect(CATEGORIES).toContain(c);
    expect(used.size).toBeGreaterThanOrEqual(3);
  });
});

describe('서비스 카드 데이터 (홈·소개·/en 공용)', () => {
  it('모든 서비스에 언어 배지가 있고, 배지 값은 KR/EN 뿐이다', () => {
    for (const s of SERVICES) {
      expect(s.languages.length, s.name).toBeGreaterThan(0);
      for (const code of s.languages) expect(['KR', 'EN']).toContain(code);
      expect(new Set(s.languages).size, `${s.name} — 배지 중복`).toBe(s.languages.length);
    }
  });

  it('첫 배지는 그 서비스의 기본 화면 언어다 — 영어 화면뿐인 도구는 포켓코리아 하나', () => {
    for (const s of SERVICES) expect(['KR', 'EN']).toContain(s.languages[0]);
    const enFirst = SERVICES.filter((s) => s.languages[0] === 'EN').map((s) => s.name);
    expect(enFirst).toEqual(['포켓코리아']);
  });

  it('표시 번호가 01부터 빈 번호 없이 이어지고 주소는 https 다', () => {
    const nos = SERVICES.map((s) => s.no);
    expect(new Set(nos).size).toBe(nos.length);
    expect(nos).toEqual(SERVICES.map((_, i) => String(i + 1).padStart(2, '0')));
    for (const s of SERVICES) expect(s.href, s.name).toMatch(/^https:\/\//);
  });

  it('카드마다 역할 라벨과 무료 범위 한 줄이 있다 (국문·영문)', () => {
    for (const s of SERVICES) {
      expect(s.role.trim().length, `${s.name} role`).toBeGreaterThan(1);
      expect(s.roleEn.trim().length, `${s.name} roleEn`).toBeGreaterThan(1);
      expect(s.free.trim().length, `${s.name} free`).toBeGreaterThan(10);
      expect(s.freeEn.trim().length, `${s.name} freeEn`).toBeGreaterThan(10);
    }
  });

  it('카드마다 최근 업데이트 날짜가 있고 미래 날짜를 쓰지 않는다', () => {
    // "오늘"은 사이트 기준 시간대(Asia/Seoul)의 날짜로 봅니다. UTC 자정과 비교하면 한국 시간 오전 9시 전에는
    // 오늘 반영된 날짜가 미래로 오판되는데(2026-12-17 포켓코리아), 그 가짜 실패를 없애려고 문자열로 비교한다.
    const todaySeoul = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
    for (const s of SERVICES) {
      expect(s.updated, `${s.name} updated`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const time = Date.parse(`${s.updated}T00:00:00Z`);
      expect(Number.isNaN(time), `${s.name} updated 날짜`).toBe(false);
      // 업데이트 날짜는 '이미 반영된 날'이어야 하므로 오늘(한국 시간)을 넘지 않는다.
      expect(s.updated <= todaySeoul, `${s.name} updated 가 미래가 아니다`).toBe(true);
    }
  });

  it('카드 아이콘은 정해진 모양 키 중 하나이고 겂치지 않는다', () => {
    const keys = SERVICES.map((s) => s.icon);
    for (const key of keys) expect(['find', 'recipe', 'card', 'book', 'pin']).toContain(key);
    expect(new Set(keys).size, '서비스마다 다른 아이콘').toBe(keys.length);
  });

  it('카드에 실제 화면 썸네일을 쓰지 않는다 (사용하지 않는 에셋·참조 없음)', () => {
    expect(existsSync(join(ROOT, 'public', 'service-thumbs')), 'public/service-thumbs 가 없다').toBe(false);
    expect(existsSync(join(ROOT, 'scripts', 'capture-thumbs.py')), '캐처 스크립트가 없다').toBe(false);
    for (const s of SERVICES) expect('thumb' in s, `${s.name} thumb`).toBe(false);

    for (const file of ['src/lib/services.ts', 'src/components/ServicePick.astro', 'src/pages/index.astro', 'src/pages/en.astro']) {
      const text = readFileSync(join(ROOT, file), 'utf8');
      expect(text, file).not.toMatch(/service-thumbs/);
    }
    // 첫 화면 카드는 이미지 대신 아이콘·타이포로 그린다.
    expect(readFileSync(join(ROOT, 'src/components/ServicePick.astro'), 'utf8')).not.toMatch(/<img\b/);
  });

  it('업데이트 날짜는 국문·영문 문구로 바꿔 쓴다', () => {
    expect(formatUpdated('2026-12-14')).toBe('12월 14일 업데이트');
    expect(formatUpdated('2026-12-14', 'en')).toBe('Updated Dec 14');
    // 형식이 깨진 값은 숨기지 않고 원문을 그대로 보여 준다.
    expect(formatUpdated('2026-13-40')).toBe('2026-13-40');
  });

  it('영문 페이지(/en)에 쓸 이름·소개·태그가 비어 있지 않다', () => {
    for (const s of SERVICES) {
      expect(s.nameEn.trim().length, `${s.name} nameEn`).toBeGreaterThan(1);
      expect(s.summaryEn.trim().length, `${s.name} summaryEn`).toBeGreaterThan(20);
      expect(s.tagsEn.length, `${s.name} tagsEn`).toBeGreaterThan(0);
    }
  });
});

describe('콘텐츠 안전: 실제 공개물', () => {
  const targets = [
    ...postFiles.map((f) => ({ label: `content/blog/${f}`, path: join(CONTENT_DIR, f) })),
    ...['src/pages', 'src/components', 'src/layouts', 'src/lib']
      .flatMap((d) => walk(join(ROOT, d)))
      .filter((p) => /\.(astro|ts)$/.test(p))
      .map((p) => ({ label: relative(ROOT, p).split('\\').join('/'), path: p })),
  ];

  it('검사 대상이 비어 있지 않다', () => {
    expect(targets.length).toBeGreaterThan(10);
  });

  for (const { label, path } of targets) {
    it(`${label} — 금지어·개인정보 없음`, () => {
      const found = scan(readFileSync(path, 'utf8'));
      expect(found, found.map((f) => `${f.rule}: ${f.hits.join(', ')}`).join(' / ')).toEqual([]);
    });
  }
});

describe('콘텐츠 안전: 규칙 자체 검증', () => {
  const rule = (name: string) => rules.find((r) => r.name === name)!;

  it('가족 실명을 잡는다', () => {
    expect(rule('가족 실명').find('오늘 도윤이와 함께')).toHaveLength(1);
    expect(rule('가족 실명').find('도도넥스트를 만든 사람')).toEqual([]);
  });

  it('직장 정보를 잡는다', () => {
    expect(rule('직장·조직 정보').find('삼성전자에 다닌다')).toHaveLength(1);
    expect(rule('직장·조직 정보').find('삼성카드 실적')).toHaveLength(1);
    expect(rule('직장·조직 정보').find('회사에 다닌다')).toEqual([]);
  });

  it('전화번호·주민번호를 잡는다', () => {
    expect(rule('개인 전화번호').find('010-1234-5678')).toHaveLength(1);
    expect(rule('개인 전화번호').find('2026-12-12')).toEqual([]);
    expect(rule('주민등록번호').find('900101-1234567')).toHaveLength(1);
  });

  it('이메일은 대표 주소와 예시만 허용한다', () => {
    expect(rule('허용되지 않은 이메일').find('dodoinc.kr@gmail.com')).toEqual([]);
    expect(rule('허용되지 않은 이메일').find('a@example.com')).toEqual([]);
    expect(rule('허용되지 않은 이메일').find('me@gmail.com')).toHaveLength(1);
  });

  it('비밀키 패턴을 잡는다', () => {
    expect(rule('비밀키 패턴').find('AIza' + 'a'.repeat(35))).toHaveLength(1);
    expect(rule('비밀키 패턴').find('ghp_' + 'A'.repeat(36))).toHaveLength(1);
    expect(rule('비밀키 패턴').find('dodoinc.kr@gmail.com')).toEqual([]);
  });

  it('내부 지표를 잡는다', () => {
    expect(rule('내부 지표·수익 수치').find('이번 달 MRR 은')).toHaveLength(1);
    expect(rule('내부 지표·수익 수치').find('월 매출이 늘었다')).toHaveLength(1);
    expect(rule('방문자·구독자 수치').find('방문자 수 3,200명')).toHaveLength(1);
    // 일반론은 통과시킨다
    expect(rule('방문자·구독자 수치').find('방문자 수에 비례합니다')).toEqual([]);
  });

  it('과장 표현을 잡는다', () => {
    expect(rule('과장·보증 표현').find('100% 보장합니다')).toHaveLength(1);
    expect(rule('과장·보증 표현').find('확인 후 안내합니다')).toEqual([]);
  });

  it('scan 은 걸린 규칙만 돌려준다', () => {
    expect(scan('평범한 문장입니다.')).toEqual([]);
    const found = scan('연락은 me@gmail.com 으로');
    expect(found).toHaveLength(1);
    expect(found[0].rule).toBe('허용되지 않은 이메일');
  });
});

describe('파비콘', () => {
  // 네이버 서치어드바이저 사이트 진단은 <link rel="icon"> 과 무관하게 /favicon.ico 를 직접 요청한다.
  // 이전에는 public/favicon.svg 만 있어 /favicon.ico 가 404 로 잡혔다 (2026-12-20).
  const ico = readFileSync(join(ROOT, 'public', 'favicon.ico'));

  it('public/favicon.ico 는 16·32·48 멀티사이즈 ICO 다', () => {
    expect(ico.readUInt16LE(0), 'reserved').toBe(0);
    expect(ico.readUInt16LE(2), 'type=icon').toBe(1);
    const count = ico.readUInt16LE(4);
    expect(count).toBe(3);
    const sizes: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const off = 6 + i * 16;
      const width = ico.readUInt8(off);
      const height = ico.readUInt8(off + 1);
      const bpp = ico.readUInt16LE(off + 6);
      const bytes = ico.readUInt32LE(off + 8);
      const dataOff = ico.readUInt32LE(off + 12);
      expect(bpp, '32-bit').toBe(32);
      expect(dataOff + bytes, '파일 범위 안').toBeLessThanOrEqual(ico.length);
      expect(ico.subarray(dataOff, dataOff + 4).toString('hex'), 'PNG 서명').toBe('89504e47');
      sizes.push(`${width}x${height}`);
    }
    expect(sizes.sort()).toEqual(['16x16', '32x32', '48x48']);
  });

  it('head 가 /favicon.ico 와 /favicon.svg 를 모두 가리킨다', () => {
    const layout = readFileSync(join(ROOT, 'src/layouts/BaseLayout.astro'), 'utf8');
    expect(layout).toContain('<link rel="icon" href="/favicon.ico" sizes="any" />');
    expect(layout).toContain('<link rel="icon" href="/favicon.svg" type="image/svg+xml" />');
  });
});
