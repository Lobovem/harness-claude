// PreToolUse(Bash|PowerShell): спрашиваем подтверждение перед мутирующими git/glab.
// Проверяем всю строку команды, поэтому ловит и `git add . && git commit`, и `git -C <path> commit`.
import { readFileSync } from 'node:fs';

// Мутирующие подкоманды git. Между `git` и подкомандой допускаем любые аргументы в пределах одной команды
// (`-C "путь с пробелом"`, `-c k="a b"`): лишний вопрос безопаснее пропуска.
const GIT_MUTATING = String.raw`add|commit|push|merge|rebase|clean|reset\b[^|;&\n]*--hard|tag\b(?!\s+(?:-l|--list)\b)|branch\b[^|;&\n]*\s(?:-d|--delete)`;
const GLAB = String.raw`\bglab(?:\.exe)?`;

const rules = [
  // note: любой подкоманд кроме `list` (create/resolve/reopen/delete и `note <id> -m`), чтобы не пропустить новые
  [new RegExp(`${GLAB}\\s+mr\\s+(?:(?:create|merge|approve|update|close|reopen|rebase)\\b|note\\b(?!\\s+list\\b))`, 'i'),
    'Команда меняет GitLab (glab mr create/merge/approve/update/close/reopen/rebase/note). Подтверди выполнение.'],
  // glab api меняет данные при не-GET методе или при передаче полей (-f/-F/--field/--input)
  [new RegExp(`${GLAB}\\s+api\\b.*(?:(?:-X|--method)[\\s=]*(?:POST|PUT|PATCH|DELETE)\\b|\\s(?:-f|-F|--field|--raw-field|--input)\\b)`, 'i'),
    'Команда меняет GitLab через glab api (не-GET). Подтверди выполнение.'],
  [new RegExp(`\\bgit(?:\\.exe)?\\b[^|;&\\n]*?\\s(?:${GIT_MUTATING})\\b`, 'i'),
    'Команда меняет git (add/commit/push/merge/rebase/clean/reset --hard/tag/branch -d). Подтверди выполнение.'],
];

const ask = (reason) => process.stdout.write(JSON.stringify({
  hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: reason },
}));

try {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  const command = String(input?.tool_input?.command ?? '');
  const hit = rules.find(([re]) => re.test(command));
  if (hit) ask(hit[1]);
} catch (err) {
  // Fail closed: без разбора ввода не знаем, что за команда. Лучше лишний вопрос, чем молчаливый пропуск.
  ask(`git-glab-policy: не удалось разобрать ввод хука (${err.message}). Подтверди выполнение.`);
}
