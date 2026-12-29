// SubagentStart(agent-planner): бриф лежит в plan-файле сессии (plansDirectory, имя оканчивается на id сессии).
// Отдельный от plan-context.mjs: тот говорит «работай по плану, ревьюер сверит diff», планировщику это не подходит.
import { readFileSync } from 'node:fs';
import { findPlan } from './find-plan.mjs';

const out = (additionalContext) => process.stdout.write(JSON.stringify({
  hookSpecificOutput: { hookEventName: 'SubagentStart', additionalContext },
}));

try {
  const { session_id: sid, cwd } = JSON.parse(readFileSync(0, 'utf8'));
  const path = findPlan(sid, cwd);
  out(path
    ? `Бриф этой сессии: ${path}. Первым действием прочитай его (Read) и спланируй строго по нему.`
    : 'Брифа нет: plan-файл этой сессии не найден. Верни ошибку, не планируй вслепую.');
} catch {
  out('Не удалось определить бриф сессии. Верни ошибку, не планируй вслепую.');
}
