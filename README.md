# 도도넥스트 블로그 (dodonext.com)

도도 주식회사(DODO INC)의 공식 홈 + 블로그. Astro 7 정적 사이트를 Cloudflare Workers 로 배포한다.
서버·DB 없이 파일과 정적 HTML 만으로 돌아가서 유지비가 사실상 0원이다.

- 홈 `/` — 도도넥스트 소개, 운영 중인 도구 5개(혜택레이더·오토레시피·AI 명함·하루리드·포켓코리아), 최신 글 3편
- 블로그 `/blog`, `/blog/[category]`, `/blog/[category]/[slug]` — 카테고리 6개(ai-tools·benefits·education·ai-diary·play-lab·story)
- Play · 실험실 `/play` — 가벼운 웹 실험 10종 소개(맨 위 「오늘의 픽」 `나만 아는 정답` → `/play/rare/`, 그 바로 아래 그리드 첫 자리에 「Deadpan Derby」(NEW) → `/play/derby`, 이어서 「2026 우리 카톡방 결산」 → `/play/wrapped/`, 「정확히 10.000초」 → `/play/10s/`, 「로봇청소기 구조대」 → `/play/robovac/`, 「우리 단톡방 성향 월드컵」 → `/play/worldcup/`, 「감정카드」 → `/play/mood/`, 「오늘의 60초 기록 배틀」 → `/play/battle60/`, 「AI 괴물 연구소」 → `/play/monster/`, 「우리만의 암구호」 → `/play/codeword/` 모두 열림, 기존 `/play/family-code` 유지). 카드마다 플레이 스크린샷(Deadpan Derby만 로봇 두 마리 일러스트, `public/images/play/*.webp`, 800×500)을 크게 얹은 진열대(오늘의 픽 가로 와이드 히어로 + PC 2열 · 폰 1열 그리드 — `src/components/PlayCard.astro`), 홈 아래쪽에 작은 배너
- `/play` 탐색 UX — 분류 필터 칩 4개(`전체`·`게임·퀴즈`·`테스트·공유`·`기록·유틸`), 한 줄 검색(제목·설명·태그, 결과 0건이면 빈 상태 안내), 「최근 한 거」(카드를 누르면 `localStorage` 에 최신순 최대 3개 기억, 재방문 때 상단에 작게 표시 — 기록 없으면 숨김), `archived` 실험을 접어 두는 「지난 실험 더 보기」 자리(`season` 필드 포함, 지금은 0종이라 버튼이 그려지지 않는다). 모두 클라이언트 JS 라 서버 비용 없음 — `src/lib/play-filter.ts`
- `/play` 인기 자동 정렬 — 위 목록 순서가 기본 추천 순이고, 페이지가 켜질 때 같은 출처 `GET /play/rank.json` 피드를 읽어 실측 counts 가 큰 순으로 오늘의 픽 아래 그리드 카드를 다시 줄 세운다(동점·0회·피드 실패·1.5초 지연은 기본 순 유지 — `src/lib/play-rank.ts`). `public/play/rank.json` 은 지금 빈 counts 플레이스홀더이며, 같은 경로에 실제 집계(허브 클릭 수 등)를 채우면 페이지를 다시 배포하지 않아도 순서가 바뀐다
- SEO — 사이트맵, RSS(`/rss.xml`), JSON-LD(WebSite·Organization·Blog·BlogPosting·BreadcrumbList), canonical, OG/Twitter 카드, 모바일 우선 레이아웃
- 안전 검사 — 금지어·개인정보·frontmatter·분량을 빌드 전에 확인

## 글 쓰는 법

`src/content/blog/` 에 마크다운 파일을 하나 추가하면 끝이다. 파일명이 그대로 URL 의 slug 가 된다.
목록·카테고리·RSS·사이트맵은 자동으로 갱신된다.

```md
---
title: "글 제목 (8~80자)"
description: "검색 결과에 보일 요약 (50~200자)"
date: "2026-12-12"
category: "ai-tools" # ai-tools | benefits | education | ai-diary | play-lab | story
tags: ["AI 검색", "문의"]
draft: false # true 면 목록·RSS·사이트맵에서 빠진다
featured: false # true 면 홈·목록에서 크게 보인다
---

본문은 `##` 부터 시작한다. (H1 은 frontmatter 의 title 이 담당)
```

- 이미지는 `public/` 에 두고 `/이미지명.png` 로 부른다.
- 내부 링크는 `/blog/ai-tools/ai-search-inquiry-checklist` 처럼 절대 경로로 쓴다.
- 같은 내용을 네이버 블로그·브런치에 그대로 복사하지 않는다(중복 문서로 평가가 깎인다).

## 명령어

```bash
npm install
npm run dev            # http://localhost:4321
npm run build          # dist/ 생성
npm run preview        # 빌드 결과 미리보기
npm test               # vitest (글 스키마·콘텐츠 안전)
npm run check          # astro check (타입)
npm run check:content  # 금지어·개인정보 검사만 단독 실행
npm run deploy         # wrangler deploy (Cloudflare 로그인 필요)
```

## 배포

GitHub Actions(`.github/workflows/deploy.yml`)가 `main` push 마다
`check:content` → `test` → `check` → `build` → `wrangler deploy` 를 실행한다.
저장소 Settings 에 아래를 넣어야 실제 배포가 된다.

| 종류 | 이름 | 값 |
|---|---|---|
| Secret | `CLOUDFLARE_API_TOKEN` | Workers 편집 권한 토큰 |
| Secret | `CLOUDFLARE_ACCOUNT_ID` | 법인 Cloudflare 계정 ID |
| Variable | `PUBLIC_SITE_URL` | `https://dodonext.com` (실제 도메인) |
| Variable | `PUBLIC_CONTACT_EMAIL` | (선택) 문의 주소. 기본 `dodoinc.kr@gmail.com` |

`PUBLIC_SITE_URL` 이 없으면 프리뷰 모드(전체 noindex)로 빌드만 하고 배포는 건너뛴다.
도메인은 `https://dodonext.com` 으로 연결되어 있다. Workers & Pages → `dodolab-blog` → Settings → Domains & Routes 에서 확인·추가한다.
저장소·Worker 이름(`dodolab-blog`)은 배포 연속성을 위해 그대로 두었다.

## 운영 본부 (분리됨)

운영 본부는 이 저장소에 없다. `https://ops.dodonext.com` 의 `/ops`(관리자)·`/agent/<열쇠>`(에이전트별)는
별도 Private 저장소 **`daromy99/dodonext-ops`** 의 Worker 가 맡는다(설정은 그 저장소의 `docs/ops.md`).
이 저장소는 정적 사이트만 배포하며, Worker 스크립트(`main`)를 두지 않으므로 모든 요청이 정적 자산에서 끝난다.
`dodonext.com/ops`·`dodonext.com/agent/*` 는 더 이상 열리지 않는다.

## 방문 통계

dodonext.com 존의 Cloudflare Web Analytics 자동 주입(Automatic setup)이 HTML 끝에 비콘을 붙인다.
`src/lib/analytics.ts` 의 인라인 게이트가 `<head>` 에서 그 비콘보다 먼저 실행되어 집계에서 뺄 방문을 거른다.

- `?analytics=off` — 이 브라우저를 **30일** 동안 집계에서 뺀다(만료 시각을 localStorage 에 적는다).
- `?analytics=on` — 제외를 지우고 다시 집계한다.
- `navigator.webdriver` 가 true 인 자동화 브라우저(Playwright·Selenium 등)는 저장과 무관하게 늘 빠진다.

게이트는 비콘을 따로 넣지 않는다. 존 자동 주입 비콘 하나만 쓰고, 제외할 방문에서만 `window.__cfBeacon` 을 미리 채워
비콘이 아무것도 보내지 못하게 막는다 — 중복 집계가 없고, 토큰 변수(`PUBLIC_CF_ANALYTICS_TOKEN`)도 필요 없다.
제외된 방문도 존이 붙인 비콘 스크립트 자체는 내려받지만 RUM 은 한 건도 보내지 않는다.
존 자동 주입을 끄면 이 사이트는 아무것도 집계하지 않는다.

`public/play/413`·`10s`·`wrapped` 의 독립 게임 페이지는 BaseLayout 을 쓰지 않아 같은 게이트를 각 HTML 의 `<head>` 에
직접 넣었다(내용이 `ANALYTICS_GATE_JS` 와 같은지 `tests/analytics.test.ts` 가 검사한다).

## 콘텐츠 안전 규칙

`scripts/content-rules.mjs` 에 규칙이 모여 있고, `npm run check:content` 가 글과 화면 문구 전체를 검사한다.

- 가족 실명, 직장·조직 정보, 개인 전화번호, 주민등록번호
- 대표 문의 주소(`dodoinc.kr@gmail.com`) 외 이메일
- 비밀키 패턴, 내부 지표(MRR·방문자 수 등), 플레이스홀더, 과장·보증 표현

규칙에 걸리면 빌드가 멈춘다. 새 규칙은 `scripts/content-rules.mjs` 에 추가하고
`tests/site.test.ts` 에 검증 케이스를 함께 넣는다.
