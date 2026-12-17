#!/usr/bin/env node
/**
 * 에이전트(또는 관리자) 열쇠를 만든다. 열쇠는 화면에만 한 번 보여 주고, Worker 비밀값에는 sha256 해시만 넣는다.
 *
 *   node scripts/ops-key.mjs muse                # 뮤즈 열쇠 하나
 *   node scripts/ops-key.mjs moduai:이음큐브      # 모두의AI 중 이음큐브 열쇠 (구성원별로 따로 끌 수 있다)
 *   node scripts/ops-key.mjs owner               # 광욱님 로그인 열쇠
 *   node scripts/ops-key.mjs muse gemini gpt ... # 여러 개를 한 번에 → AGENT_KEYS 에 넣을 JSON 도 출력
 *
 * 끄기: AGENT_KEYS JSON 에서 그 해시 줄을 지우고 `npx wrangler secret put AGENT_KEYS` 로 다시 넣는다.
 */
import { createHash, randomBytes } from 'node:crypto';

const ids = process.argv.slice(2);
if (ids.length === 0) {
  console.error('사용법: node scripts/ops-key.mjs <에이전트 id>[:구성원] ...');
  process.exit(1);
}

const map = {};
console.log('열쇠는 지금 한 번만 보입니다. 각 에이전트에게 주소로 전달하고, 이 화면은 닫으세요.\n');
for (const id of ids) {
  if (!/^[a-z0-9-]+(:[^\s:]{1,20})?$/.test(id)) {
    console.error(`잘못된 id: ${id}`);
    process.exit(1);
  }
  const key = randomBytes(24).toString('base64url');
  const hash = createHash('sha256').update(key).digest('hex');
  map[hash] = id;
  console.log(id === 'owner' ? `owner  관리자 열쇠: ${key}  (dodonext.com/ops/login 에 입력)` : `${id}  주소: https://dodonext.com/agent/${key}`);
}
console.log('\nAGENT_KEYS 에 합칠 항목 (기존 항목과 합쳐서 넣으세요):');
console.log(JSON.stringify(map, null, 2));
