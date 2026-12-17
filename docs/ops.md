# 운영 본부 페이지 (`/ops`, `/agent/<열쇠>`)

dodonext.com 안에 광욱님과 에이전트만 여는 운영 화면을 둔다. 공개 사이트는 지금처럼 정적 파일로 나가고,
`/ops`·`/agent/*` 요청만 Worker 스크립트(`worker/`)가 받는다(`wrangler.jsonc` 의 `run_worker_first`).

- **작업 내용은 이 저장소에 없다.** 사업·에이전트·역할·할 일은 비공개 본부 저장소(`dodonext-hq`)의
  `hub.config.json`, `AGENTS.md`, 이슈에 있고, Worker 가 GitHub API 로 읽어 보여 준다(2분 캐시).
  이 저장소는 공개라서 읽는 코드만 둔다.
- 검색엔진 차단: `X-Robots-Tag: noindex`, `robots.txt` 의 `Disallow`, 사이트맵 제외.
- 주소에 열쇠가 들어 있으므로 `Referrer-Policy: no-referrer` 로 다른 사이트에 주소가 새지 않게 한다. 스크립트는 쓰지 않는다.
- 설정이 비어 있으면 화면이 열리지 않는다(fail closed).

| 주소 | 누가 | 내용 |
|---|---|---|
| `/ops` | 광욱님 | 한눈에 숫자, 결정 대기, 사업별 현황(상태판·트래픽·퍼널), 단계 보드, 에이전트별 다음 일, 새 사업 아이템, 지식 적립, 정기 검토 |
| `/ops/agent/<id>` | 광욱님 | 그 에이전트가 보는 화면 미리보기 |
| `/agent/<열쇠>` | 에이전트 | 내 역할, 지금 할 일, 현황 브리핑, 결과 제출 양식 |
| `/agent/<열쇠>.md` | 에이전트 | 같은 내용의 글 버전 (어떤 AI든 붙여 넣기 쉽게) |
| `/agent/<열쇠>/guide.md` | 에이전트 | 본부 저장소의 `AGENTS.md` 전체 |
| `POST /agent/<열쇠>/submit` | 에이전트 | 결과 제출 → 본부 저장소 이슈/댓글 (항상 `inbox` 라벨) |

## 병합 후 설정 (한 번만)

PR 이 병합되어 배포되면 Cloudflare 대시보드 → **Workers & Pages → dodolab-blog → Settings → Variables and Secrets**
에서 **Secret** 종류로 아래 값을 넣는다. (터미널이면 `npx wrangler secret put 이름`.) 넣은 뒤 바로 적용된다.

### 1. `GITHUB_TOKEN` — 본부 저장소 읽기 + 이슈 쓰기 (필수)

1. GitHub → Settings → Developer settings → **Fine-grained personal access tokens → Generate new token**
2. Repository access: **Only select repositories → `dodonext-hq`** 하나만
3. Permissions → Repository permissions: **Contents: Read-only**, **Issues: Read and write** (Metadata 는 자동으로 Read-only)
4. 만료일을 정하고(최대 1년) 만든 토큰을 `GITHUB_TOKEN` 으로 넣는다. 만료 전에 새로 만들어 바꾼다.

### 2. `AGENT_KEYS` — 에이전트·관리자 열쇠 (필수)

저장소를 받은 컴퓨터에서:

```bash
node scripts/ops-key.mjs owner pickle claude muse gemini gpt bird moduai:에이닷올 moduai:이음큐브 moduai:톡톡박사
```

- 화면에 각자의 주소(`https://dodonext.com/agent/...`)와 관리자 열쇠가 **한 번만** 나온다. 에이전트에게 주소를 전달한다.
- 마지막에 나온 JSON 전체를 `AGENT_KEYS` 로 넣는다. 열쇠 자체가 아니라 sha256 해시만 저장된다.
- **한 에이전트만 끄기:** JSON 에서 그 줄을 지우고 다시 넣는다. **새로 발급:** 그 id 로 다시 만들어 줄을 바꾼다.
- 에이전트 id 는 본부 저장소 `hub.config.json` 의 `agents[].id` 와 같아야 한다.

### 3. `SESSION_SECRET` — 관리자 로그인 쿠키 서명 (필수)

```bash
openssl rand -base64 32
```

나온 값을 넣는다. 이걸 바꾸면 모든 로그인이 풀린다.

이제 `https://dodonext.com/ops/login` 에서 2번의 관리자 열쇠로 들어간다(30일 유지). 비밀번호 관리자에 저장해 두면 편하다.

### 4. (선택) Cloudflare Access — 구글 계정 로그인

관리자 열쇠 대신, 또는 그 앞에 한 겹 더 구글 계정 로그인을 걸 수 있다.

1. Cloudflare Zero Trust → Access → Applications → **Add an application → Self-hosted**
2. Domain `dodonext.com`, Path `ops` (에이전트 주소 `/agent` 는 넣지 않는다)
3. Policy: Allow, Include → Emails → 광욱님 메일 주소
4. 로그인 방법: Google 또는 One-time PIN
5. 앱의 **Application Audience (AUD) Tag** 를 `ACCESS_AUD`, 팀 도메인(`<팀>.cloudflareaccess.com`)을 `ACCESS_TEAM_DOMAIN` 으로 넣는다.
   Worker 가 Access 토큰의 서명까지 직접 확인한다.

Zero Trust 무료 플랜(50명까지)은 가입할 때 결제 수단 등록을 요구할 수 있다. 원하지 않으면 이 단계는 건너뛰고 관리자 열쇠만 써도 된다.

### 5. (선택) 트래픽 — Cloudflare Web Analytics (무료)

1. Cloudflare → My Profile → API Tokens → **Create Token → Custom token**
2. Permissions: **Account → Account Analytics → Read** 하나만, Account Resources: 법인 계정
3. 토큰을 `CF_ANALYTICS_TOKEN`, 계정 ID(대시보드 오른쪽 아래)를 `CF_ACCOUNT_ID` 로 넣는다.

본부 설정의 `businesses[].traffic.host` 별로 최근 14일 페이지뷰·방문을 한 번에 읽는다(10분 캐시).
사이트에 Web Analytics 비콘이 없으면 "데이터 없음"으로 나온다.

## 퍼널 설정 (본부 저장소 `hub.config.json`)

사업마다 `funnel` 을 고른다. 설정이 없거나 실패하면 화면에 "퍼널 미설정" 또는 이유가 나오고 나머지는 그대로 그린다.

```jsonc
// 1) 경로 퍼널: 트래픽 토큰만 있으면 바로 된다. 최근 7일 경로별 페이지뷰. 끝이 * 면 앞부분이 같은 경로를 더한다.
"funnel": { "type": "pages", "steps": [
  { "label": "방문", "path": "/" },
  { "label": "가이드 열람", "path": "/guides/*" },
  { "label": "구독 완료", "path": "/subscribe/done" }
] }

// 2) 제품 집계: 제품 Worker 가 D1 이벤트를 숫자로만 집계해 내놓는 주소. 개인정보는 내보내지 않는다.
"funnel": { "type": "endpoint", "url": "https://haruread.com/api/ops/funnel", "secret": "FUNNEL_KEY_HARUREAD" }
```

제품 집계 주소의 약속:

- `GET`, 헤더 `Authorization: Bearer <비밀값>` 이 맞을 때만 응답한다. 비밀값은 양쪽 Worker 에 같은 값을 넣는다
  (이 Worker 에는 `secret` 에 적은 이름으로).
- 응답: `{ "range": "최근 7일", "steps": [{ "label": "가입", "count": 12 }, { "label": "첫 미션", "count": 5 }] }`
  — 숫자만, 단계 12개까지.

## 코드

| 파일 | 하는 일 |
|---|---|
| `worker/index.ts` | `/ops`·`/agent` 만 처리하고 나머지는 정적 자산으로 넘김 |
| `worker/ops/router.ts` | 주소별 처리, 로그인, 제출 |
| `worker/ops/auth.ts` | 열쇠 해시 확인, 서명 쿠키, Cloudflare Access 토큰 확인 |
| `worker/ops/github.ts` | 본부 저장소 읽기(캐시), 이슈·댓글 쓰기 |
| `worker/ops/board.ts` | 라벨로 보드·사업 요약·"다음 할 일" 계산 |
| `worker/ops/analytics.ts` | 트래픽(GraphQL)·퍼널 |
| `worker/ops/render.ts` | 화면(HTML)과 글 버전(Markdown) |
| `scripts/ops-key.mjs` | 열쇠 만들기 |
| `tests/ops.test.ts` | 위 동작 테스트 |
