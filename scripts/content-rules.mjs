/**
 * 공개물에 실리면 안 되는 것들을 찾는 규칙 모음.
 * 블로그 글(src/content/blog)과 화면 문구(src)를 모두 검사한다.
 * scripts/check-content.mjs(빌드 전 검사)와 tests/content-safety.test.ts 가 같은 규칙을 쓴다.
 */

/** 규칙 하나: name + find(text) → 걸린 문자열 배열 */
export const rules = [
  {
    name: '가족 실명',
    find: (text) => matches(text, /김광욱|이지영|김도겸|김도윤|도겸|도윤|겸이/g),
  },
  {
    name: '직장·조직 정보',
    find: (text) => matches(text, /삼성전자|삼성전자|삼성|SYSTEM팀|SYSTEM\s?PLATFORM|BSP1|RTOS|사번|사내\s?대출/gi),
  },
  {
    name: '개인 전화번호',
    find: (text) => matches(text, /01[016789][-\s]?\d{3,4}[-\s]?\d{4}/g),
  },
  {
    name: '주민등록번호',
    find: (text) => matches(text, /\b\d{6}-?[1-4]\d{6}\b/g),
  },
  {
    name: '허용되지 않은 이메일',
    // 대표 문의 주소만 허용한다. 예시 주소(example.com)도 허용. TLD 는 영문자만 인정해
    // CDN 주소(pretendard@v1.3.9) 같은 문자열을 이메일로 오인하지 않는다.
    find: (text) =>
      matches(text, /[\w.+-]+@[\w-]+\.[A-Za-z]{2,}/g).filter(
        (mail) => !/^dodoinc\.kr@gmail\.com$/i.test(mail) && !/@example\.(com|org)$/i.test(mail),
      ),
  },
  {
    name: '비밀키 패턴',
    find: (text) =>
      matches(
        text,
        /sk-ant-[A-Za-z0-9_-]{10,}|AIza[0-9A-Za-z_-]{30,}|gh[pousr]_[A-Za-z0-9]{30,}|CLOUDFLARE_API_TOKEN\s*[:=]\s*\S{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/g,
      ),
  },
  {
    name: '내부 지표·수익 수치',
    find: (text) => matches(text, /\b(MRR|ARR|DAU|MAU|LTV|CAC)\b|월\s?매출|매출액|순이익|영업이익|전환율\s?\d/gi),
  },
  {
    name: '방문자·구독자 수치',
    // 일반론("방문자 수에 비례한다")은 통과시키고, 실제 숫자가 붙은 경우만 잡는다.
    find: (text) => matches(text, /(방문자|구독자|회원)\s?수[^\n]{0,12}?\d[\d,.]*/g),
  },
  {
    name: '플레이스홀더',
    find: (text) => matches(text, /\bTODO\b|\bTBD\b|\bFIXME\b|lorem ipsum|ㅇㅇㅇ|XXX/g),
  },
  {
    name: '과장·보증 표현',
    find: (text) => matches(text, /100%\s?보장|무조건\s?(성공|합격|수익)|완벽\s?보장|최고의\s?(서비스|업체)/g),
  },
];

function matches(text, re) {
  return text.match(re) ?? [];
}

/**
 * 글 하나를 검사한다.
 * @param {string} text
 * @returns {Array<{ rule: string, hits: string[] }>}
 */
export function scan(text) {
  /** @type {Array<{ rule: string, hits: string[] }>} */
  const found = [];
  for (const rule of rules) {
    const hits = rule.find(text);
    if (hits.length > 0) found.push({ rule: rule.name, hits: [...new Set(hits)] });
  }
  return found;
}
