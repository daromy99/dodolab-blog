// /ops 관리자 페이지와 /agent 에이전트 페이지가 쓰는 타입.
// 내용(사업·에이전트·역할)은 비공개 본부 저장소의 hub.config.json 에 있고, 이 공개 저장소에는 읽는 코드만 둔다.

/** Cloudflare 정적 자산 바인딩 (wrangler.jsonc 의 assets.binding) */
export interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  ASSETS: AssetsBinding;
  /** 본부 저장소 owner/name. 비우면 DEFAULT_HUB_REPO */
  HUB_REPO?: string;
  /** 본부 저장소 읽기 + 이슈 쓰기 전용 fine-grained 토큰 (Worker 비밀값) */
  GITHUB_TOKEN?: string;
  /** {"<열쇠의 sha256 hex>": "<에이전트 id 또는 owner>"} JSON (Worker 비밀값) */
  AGENT_KEYS?: string;
  /** 광욱님 로그인 쿠키 서명용 임의 문자열 (Worker 비밀값) */
  SESSION_SECRET?: string;
  /** 선택: Cloudflare Access 팀 도메인 (예: dodonext.cloudflareaccess.com) */
  ACCESS_TEAM_DOMAIN?: string;
  /** 선택: Cloudflare Access 애플리케이션 AUD 태그 */
  ACCESS_AUD?: string;
  /** 선택: 트래픽용 Cloudflare 계정 ID */
  CF_ACCOUNT_ID?: string;
  /** 선택: 트래픽용 Account Analytics 읽기 전용 토큰 */
  CF_ANALYTICS_TOKEN?: string;
  /** 퍼널 엔드포인트 비밀값 등 hub.config.json 이 이름으로 가리키는 값 */
  [name: string]: unknown;
}

export interface Ctx {
  waitUntil(promise: Promise<unknown>): void;
}

export interface Named {
  id: string;
  name: string;
  color?: string;
}

export interface Stage extends Named {
  goal?: string;
  who?: string[];
  output?: string;
  next?: string | null;
  handoff?: string;
}

export interface Agent extends Named {
  kind: 'orchestrator' | 'worker';
  role: string;
  duties?: string[];
  standing: string;
  members?: string[];
}

export interface FunnelStep {
  label: string;
  /** pages 퍼널: 경로. 끝이 * 면 앞부분이 같은 경로를 모두 더한다 */
  path?: string;
}

export interface FunnelConfig {
  type: 'none' | 'pages' | 'endpoint';
  steps?: FunnelStep[];
  /** endpoint 퍼널: 집계 JSON 주소 (https) */
  url?: string;
  /** endpoint 퍼널: Bearer 값을 담은 Worker 비밀값 이름 */
  secret?: string;
}

export interface Business extends Named {
  unit?: string;
  site?: string;
  repo?: string;
  summary?: string;
  goal?: string;
  traffic?: { host?: string };
  funnel?: FunnelConfig;
}

export interface Review extends Named {
  when?: string;
  runBy?: string;
  questions: string[];
}

export interface HubConfig {
  version: number;
  updated?: string;
  stages: Stage[];
  types: Named[];
  priorities: Named[];
  ideaStages: Named[];
  flags: Named[];
  agents: Agent[];
  businesses: Business[];
  reviews: Review[];
}

export interface Issue {
  number: number;
  title: string;
  url: string;
  state: 'open' | 'closed';
  labels: string[];
  body: string;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
  isPR: boolean;
  comments: number;
}

export interface HubData {
  repo: string;
  config: HubConfig;
  open: Issue[];
  recentClosed: Issue[];
  handbook: string;
  fetchedAt: string;
}

export interface DayPoint {
  date: string;
  views: number;
  visits: number;
}

export interface HostTraffic {
  days: DayPoint[];
  views7: number;
  visits7: number;
  viewsPrev7: number;
  paths: Record<string, number>;
}

export interface TrafficData {
  ok: boolean;
  note?: string;
  hosts: Record<string, HostTraffic>;
  fetchedAt: string;
}

export interface FunnelResult {
  ok: boolean;
  note?: string;
  source?: string;
  steps: { label: string; count: number; rate: number | null }[];
}
