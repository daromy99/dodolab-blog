// 라벨을 읽어 보드·사업 현황·에이전트별 다음 일을 계산한다. 네트워크 없이 순수 계산만 한다.
import type { Agent, Business, HubData, Issue, Stage } from './types';

export function labelOf(issue: Issue, prefix: string): string | null {
  const hit = issue.labels.find((l) => l.startsWith(`${prefix}:`));
  return hit ? hit.slice(prefix.length + 1) : null;
}

export function labelsOf(issue: Issue, prefix: string): string[] {
  return issue.labels.filter((l) => l.startsWith(`${prefix}:`)).map((l) => l.slice(prefix.length + 1));
}

export const has = (issue: Issue, label: string): boolean => issue.labels.includes(label);

const PRIO_RANK: Record<string, number> = { high: 0, mid: 1, low: 2 };

export function prioRank(issue: Issue): number {
  return PRIO_RANK[labelOf(issue, 'prio') ?? ''] ?? 1;
}

/** 우선순위 높은 것 → 오래 기다린 것(만든 날짜가 이른 것) */
export function byPriority(a: Issue, b: Issue): number {
  return prioRank(a) - prioRank(b) || Date.parse(a.createdAt) - Date.parse(b.createdAt);
}

/** 보드에 올리는 일: 상태판(type:status)은 빼고, 열린 이슈와 PR */
export function workItems(data: HubData): Issue[] {
  return data.open.filter((i) => !has(i, 'type:status'));
}

export function byStage(data: HubData): Map<string, Issue[]> {
  const out = new Map<string, Issue[]>(data.config.stages.map((s) => [s.id, []]));
  out.set('_none', []);
  for (const issue of workItems(data)) {
    if (labelOf(issue, 'type') === 'idea') continue;
    const stage = labelOf(issue, 'stage');
    (out.get(stage && out.has(stage) ? stage : '_none') as Issue[]).push(issue);
  }
  for (const list of out.values()) list.sort(byPriority);
  return out;
}

export function stageById(data: HubData, id: string | null): Stage | undefined {
  return data.config.stages.find((s) => s.id === id);
}

export interface NextItem {
  issue: Issue | null;
  why: string;
  output: string;
  nextAction: string | null;
}

/** 이슈 양식 본문에서 "다음 행동" 칸을 꺼낸다 */
export function nextActionOf(issue: Issue): string | null {
  const m = issue.body.match(/^#{2,4}\s*다음 행동[^\n]*\n+([\s\S]*?)(?=\n#{2,4}\s|$)/m);
  const value = m?.[1]?.trim();
  if (!value || value === '_No response_') return null;
  return value.split('\n')[0].slice(0, 200);
}

/**
 * "이제 뭘 하면 돼"의 답.
 * 1) 내 라벨이 붙은 열린 일  2) 오케스트레이터면 inbox → 판단 → 검증 → 배포 대기  3) 기본 일
 */
export function nextFor(data: HubData, agent: Agent, limit = 4): NextItem[] {
  const items = workItems(data).filter((i) => !has(i, 'blocked'));
  const mine = items.filter((i) => has(i, `agent:${agent.id}`)).sort(byPriority);
  const picked: NextItem[] = mine.map((issue) => {
    const stage = stageById(data, labelOf(issue, 'stage'));
    return {
      issue,
      why: '나에게 배정된 일',
      output: stage?.output ?? '결과 한 줄, 근거, 다음 행동 제안',
      nextAction: nextActionOf(issue),
    };
  });
  if (agent.kind === 'orchestrator') {
    const seen = new Set(picked.map((p) => p.issue?.number));
    const queues: Array<[string, (i: Issue) => boolean, string]> = [
      ['inbox: 새로 들어온 일 정리', (i) => has(i, 'inbox'), '사업·단계·우선순위·담당 라벨을 붙이고 inbox 를 뗀다'],
      ['판단 대기', (i) => labelOf(i, 'stage') === 'decide' && !has(i, 'needs-owner'), '결정과 이유 한 줄, 담당 라벨'],
      ['검증 대기', (i) => labelOf(i, 'stage') === 'verify', '통과/보완 의견과 근거'],
      ['배포 대기', (i) => labelOf(i, 'stage') === 'deploy', '라이브 주소와 확인 시각, 확인되면 닫기'],
    ];
    for (const [why, test, output] of queues) {
      for (const issue of items.filter(test).sort(byPriority)) {
        if (seen.has(issue.number)) continue;
        seen.add(issue.number);
        picked.push({ issue, why, output, nextAction: nextActionOf(issue) });
      }
    }
  }
  if (picked.length < limit) {
    picked.push({ issue: null, why: '배정된 일이 없을 때 하는 기본 일', output: '결과 한 줄, 근거(출처 링크·날짜), 다음 행동 제안', nextAction: agent.standing });
  }
  return picked.slice(0, limit);
}

export function statusIssue(data: HubData, biz: Business): Issue | undefined {
  return data.open.find((i) => has(i, 'type:status') && has(i, `biz:${biz.id}`));
}

/** 상태판 본문에서 브리핑에 쓸 앞부분만 (주석·빈 줄 제외) */
export function statusLines(issue: Issue | undefined, maxLines = 6): string[] {
  if (!issue) return [];
  return issue.body
    .replace(/<!--[\s\S]*?-->/g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, maxLines)
    .map((l) => l.slice(0, 160));
}

export interface BizSummary {
  biz: Business;
  status: Issue | undefined;
  open: Issue[];
  stageCounts: Array<{ stage: Stage; count: number }>;
  blocked: Issue[];
  needsOwner: Issue[];
  lastChange: Issue | undefined;
}

export function bizSummaries(data: HubData): BizSummary[] {
  const all = [...data.open, ...data.recentClosed];
  return data.config.businesses.map((biz) => {
    const tag = `biz:${biz.id}`;
    const open = workItems(data).filter((i) => has(i, tag));
    const lastChange = all
      .filter((i) => has(i, tag) && !has(i, 'type:status'))
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))[0];
    return {
      biz,
      status: statusIssue(data, biz),
      open,
      stageCounts: data.config.stages
        .map((stage) => ({ stage, count: open.filter((i) => labelOf(i, 'stage') === stage.id).length }))
        .filter((s) => s.count > 0),
      blocked: open.filter((i) => has(i, 'blocked')),
      needsOwner: open.filter((i) => has(i, 'needs-owner')),
      lastChange,
    };
  });
}

export function ideas(data: HubData): Map<string, Issue[]> {
  const out = new Map<string, Issue[]>(data.config.ideaStages.map((s) => [s.id, []]));
  const all = [...data.open, ...data.recentClosed.filter((i) => !data.open.some((o) => o.number === i.number))];
  for (const issue of all) {
    if (labelOf(issue, 'type') !== 'idea') continue;
    const stage = labelOf(issue, 'idea') ?? data.config.ideaStages[0]?.id ?? 'found';
    out.get(stage)?.push(issue);
  }
  return out;
}

export function knowledgeLog(data: HubData, limit = 10): Issue[] {
  const seen = new Set<number>();
  return [...data.open, ...data.recentClosed]
    .filter((i) => labelOf(i, 'type') === 'knowledge' && !seen.has(i.number) && seen.add(i.number))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, limit);
}

export function latestReview(data: HubData, name: string): Issue | undefined {
  return [...data.open, ...data.recentClosed]
    .filter((i) => labelOf(i, 'type') === 'review' && (i.title.includes(name) || i.body.includes(name)))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];
}

export function agentName(data: HubData, id: string | null): string {
  if (!id) return '';
  return data.config.agents.find((a) => a.id === id)?.name ?? id;
}

export function bizName(data: HubData, id: string | null): string {
  if (!id) return '';
  const b = data.config.businesses.find((x) => x.id === id);
  return b ? `${b.unit ? `${b.unit} ` : ''}${b.name}` : id;
}
