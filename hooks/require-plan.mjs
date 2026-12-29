// PreToolUse(Agent|Task): кодер и agent-test-writer не стартуют без утверждённого плана сессии.
// План появляется только через ExitPlanMode (approve пользователя) в plansDirectory; его же отдаёт кодеру plan-context.mjs.
import { readFileSync } from 'node:fs';
import { findPlan } from './find-plan.mjs';

const CODERS = new Set(['agent-test-writer', 'agent-coder-vue', 'agent-coder-react', 'agent-coder-html', 'agent-coder-react-native']);

const deny = (reason) => process.stdout.write(JSON.stringify({
  hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason },
}));

try {
  const { session_id: sid, cwd, tool_input: input } = JSON.parse(readFileSync(0, 'utf8'));
  if (CODERS.has(input?.subagent_type) && !findPlan(sid, cwd)) {
    deny(`Нет утверждённого плана этой сессии (plans/*${sid}.md). Сначала EnterPlanMode: план по итогам обсуждения, затем ExitPlanMode на утверждение пользователем. После approve субагент запустится.`);
  }
} catch (err) {
  // Fail closed: не разобрали ввод — не знаем, кодер ли это. Пользователь решит сам.
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: `require-plan: не удалось разобрать ввод хука (${err.message}).` },
  }));
}
