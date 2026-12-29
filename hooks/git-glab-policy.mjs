// PreToolUse(Bash|PowerShell): спрашиваем подтверждение перед мутирующими git/glab/gh, потерей файлов и чтением .env.
// Проверяем всю строку команды, поэтому ловит и `git add . && git commit`, и `git -C <path> commit`.
import { readFileSync } from 'node:fs';

// Мутирующие подкоманды git. Между `git` и подкомандой допускаем любые аргументы в пределах одной команды
// (`-C "путь с пробелом"`, `-c k="a b"`): лишний вопрос безопаснее пропуска.
const GIT_MUTATING = String.raw`add|cherry-pick|revert|pull|commit|push|merge|rebase|clean|reset\b[^|;&\n]*--hard|tag\b(?!\s+(?:-l|--list)\b)|branch\b[^|;&\n]*\s(?:-d|--delete)`;
// Стирают незакоммиченную работу. Любой аргумент checkout с точкой считаем файлом: ветка `release/1.2` даст лишний вопрос, это дешевле потери.
const GIT_DISCARD = String.raw`restore\b|stash\s+(?:drop|clear)\b|checkout\b[^|;&\n]*\s(?:(?:--|-f|--force)(?![\w-])|[^\s|;&]*\.)|switch\b[^|;&\n]*\s(?:-f|--force|--discard-changes)(?![\w-])`;
const GLAB = String.raw`\bglab(?:\.exe)?`;
const GH = String.raw`\bgh(?:\.exe)?`;

const rules = [
  // note: любой подкоманд кроме `list` (create/resolve/reopen/delete и `note <id> -m`), чтобы не пропустить новые
  [new RegExp(`${GLAB}\\s+mr\\s+(?:(?:create|merge|approve|update|close|reopen|rebase)\\b|note\\b(?!\\s+list\\b))`, 'i'),
    'Команда меняет GitLab (glab mr create/merge/approve/update/close/reopen/rebase/note). Подтверди выполнение.'],
  [new RegExp(`${GH}\\s+pr\\s+(?:create|merge|review|comment|edit|close|reopen|ready|update-branch)\\b`, 'i'),
    'Команда меняет GitHub (gh pr). Подтверди выполнение.'],
  // glab api и gh api меняют данные при не-GET методе или при передаче полей (-f/-F/--field/--input)
  [new RegExp(`(?:${GLAB}|${GH})\\s+api\\b.*(?:(?:-X|--method)[\\s=]*(?:POST|PUT|PATCH|DELETE)\\b|\\s(?:-f|-F|--field|--raw-field|--input)\\b)`, 'i'),
    'Команда меняет GitLab/GitHub через api (не-GET). Подтверди выполнение.'],
  [new RegExp(`\\bgit(?:\\.exe)?\\b[^|;&\\n]*?\\s(?:${GIT_MUTATING})\\b`, 'i'),
    'Команда меняет git (add/cherry-pick/revert/pull/commit/push/merge/rebase/clean/reset --hard/tag/branch -d). Подтверди выполнение.'],
  [new RegExp(`\\bgit(?:\\.exe)?\\b[^|;&\\n]*?\\s(?:${GIT_DISCARD})`, 'i'),
    'Команда может стереть незакоммиченные правки (restore/checkout файлов/stash drop/switch -f). Подтверди выполнение.'],
  [/(?<![-\w])(?:rm\b[^|;&\n]*\s-(?:[a-z]*r[a-z]*|-recursive)\b|(?:Remove-Item|ri|rd|rmdir|del|erase)\b[^|;&\n]*\s(?:-r[a-z]*|\/s)\b)/i,
    'Рекурсивное удаление. Подтверди выполнение.'],
  [/(?:^|[\s"'=/\\<(@])\.env(?!\.(?:example|sample|template)\b)[\w.*-]*(?=$|[\s"'|;&)<>])/i,
    'Команда обращается к .env, там могут быть секреты. Подтверди выполнение.'],
  // Скачать и сразу выполнить: `curl … | bash`, `irm … | iex`, `iex (irm …)`, `bash <(curl …)`
  [/\b(?:curl|wget|irm|iwr|Invoke-RestMethod|Invoke-WebRequest)\b[^;\n]*\|\s*(?:sudo\s+)?(?:(?:ba|z)?sh|iex|Invoke-Expression)\b|\b(?:iex|Invoke-Expression)\b[^;\n]*\b(?:curl|wget|irm|iwr|Invoke-RestMethod|Invoke-WebRequest)\b|\b(?:ba|z)?sh\b[^;\n]*<\(\s*(?:curl|wget)\b/i,
    'Команда скачивает код и сразу выполняет его. Подтверди выполнение.'],
  // Деплой и миграции: по имени скрипта и известным CLI. Спрятанное внутри другого скрипта не видно.
  [/\b(?:npm|pnpm|yarn|bun)(?:\.cmd)?\s+(?:run\s+)?[\w:-]*(?:deploy|migrat)[\w:-]*|\bprisma\s+(?:migrate\s+(?:deploy|reset)|db\s+push)\b|\b(?:knex|sequelize(?:-cli)?|typeorm)\b[^|;&\n]*\s(?:db:)?migrat/i,
    'Деплой или миграция базы. Подтверди выполнение.'],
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
