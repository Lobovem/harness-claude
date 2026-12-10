// PreToolUse(Bash): спрашиваем подтверждение перед мутирующими git/glab.
// stdin: { tool_input: { command } } -> stdout: { hookSpecificOutput: { permissionDecision } }
import { readFileSync } from 'node:fs';

const input = JSON.parse(readFileSync(0, 'utf8'));
const command = String(input?.tool_input?.command ?? '').trim();

const rules = [
  [/glab\s+mr\s+(create|merge|approve|note)\b/i, 'Команда меняет GitLab (glab mr create/merge/approve/note). Подтверди выполнение.'],
  [/\bgit\s+(add|commit|push)\b/i, 'Команда меняет git (add/commit/push). Подтверди выполнение.'],
];

const hit = rules.find(([re]) => re.test(command));
if (hit) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'ask',
      permissionDecisionReason: hit[1],
    },
  }));
}
process.exit(0);
