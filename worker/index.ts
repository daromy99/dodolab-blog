// dodonext.com Worker 진입점.
// 공개 사이트는 지금처럼 정적 파일(dist/)만 내보내고, /ops·/agent 요청만 이 스크립트가 처리한다
// (wrangler.jsonc 의 assets.run_worker_first). 나머지 요청은 정적 자산으로 그대로 넘긴다.
import type { Ctx, Env } from './ops/types';
import { handleAgent, handleOps } from './ops/router';

export function isOpsPath(pathname: string): boolean {
  return pathname === '/ops' || pathname.startsWith('/ops/');
}

export function isAgentPath(pathname: string): boolean {
  return pathname.startsWith('/agent/');
}

export default {
  async fetch(request: Request, env: Env, _ctx: Ctx): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (isOpsPath(pathname)) return handleOps(request, env);
    if (isAgentPath(pathname)) return handleAgent(request, env);
    return env.ASSETS.fetch(request);
  },
};
