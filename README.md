# harness-claude

Источник правды для глобальных скиллов и субагентов Claude. Git-репозиторий, одинаков на Windows и macOS.

Что-то добавили в `skills/` или `agents/` — Claude видит после перезапуска сессии (папки `~/.claude/skills|agents` — ссылки на репозиторий).

## Подключение на новой машине (один раз)

Windows (cmd), путь к репозиторию свой:

```bat
mklink /J "%USERPROFILE%\.claude\skills" "D:\Work\harness-claude\skills"
mklink /J "%USERPROFILE%\.claude\agents" "D:\Work\harness-claude\agents"
mklink /J "%USERPROFILE%\.claude\hooks" "D:\Work\harness-claude\hooks"
```

Глобальный `~/.claude/CLAUDE.md` — файл из одной строки с импортом (путь свой), копировать и обновлять его не нужно:

```
@D:/Work/harness-claude/CLAUDE.md
```

macOS:

```bash
ln -s ~/Work/harness-claude/skills ~/.claude/skills
ln -s ~/Work/harness-claude/agents ~/.claude/agents
ln -s ~/Work/harness-claude/hooks ~/.claude/hooks
echo '@/Users/имя/Work/harness-claude/CLAUDE.md' > ~/.claude/CLAUDE.md
```

Если в `~/.claude` уже есть такая папка или файл — удалить перед ссылкой.

## Безопасность: хук (в `~/.claude/settings.json` на каждой машине)

Скрипт `hooks/git-glab-policy.mjs` спрашивает подтверждение перед `git add/commit/push/pull/merge/rebase/cherry-pick/revert/clean/tag`, `git reset --hard`, `git branch -d`, `glab mr create/merge/approve/update/close/reopen/rebase/note` (кроме `note list`), `gh pr create/merge/review/comment/edit/close/reopen/ready/update-branch`, `glab api`/`gh api` с не-GET методом. Также спрашивает перед потерей незакоммиченного (`git restore`, `git checkout` файлов, `git stash drop/clear`, `git switch -f/--discard-changes`), рекурсивным удалением и обращением к `.env` (кроме `.env.example`). И перед «скачать и выполнить» (`curl … | bash`, `irm … | iex`), деплоем и миграциями (скрипты `npm`/`pnpm`/`yarn`/`bun` с `deploy` или `migrat` в имени, `prisma migrate deploy/reset`, `prisma db push`, `knex`, `sequelize`, `typeorm`). Видит только текст команды: git внутри запущенного скрипта не заметит. Тест: `node --test hooks/git-glab-policy.test.mjs`. Добавить в `settings.json`, заменив `<HOME>` на свой домашний путь (`C:/Users/имя` или `/Users/имя`). Нужен `node` в PATH.

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash|PowerShell",
        "hooks": [
          { "type": "command", "command": "node \"<HOME>/.claude/hooks/git-glab-policy.mjs\"", "timeout": 5 }
        ]
      }
    ]
  }
}
```

Инструмент `Read` хук не видит, поэтому чтение `.env` через него закрывают правила в том же `settings.json` (тоже с вопросом):

```json
"permissions": {
  "ask": ["Read(**/.env)", "Read(**/.env.local)", "Read(**/.env.*.local)", "Read(**/.env.production)"]
}
```

Второй хук, `hooks/plan-context.mjs` (событие `SubagentStart`): если у сессии есть файл плана в `plans/` (имя оканчивается на id сессии), кодеры, `tester` и `git-reviewer` получают в стартовом контексте путь к нему и указание прочитать. Блок для `settings.json`:

```json
"SubagentStart": [
  {
    "matcher": "html-coder|vue-coder|react-coder|react-native-coder|git-reviewer|tester",
    "hooks": [{ "type": "command", "command": "node \"<HOME>/.claude/hooks/plan-context.mjs\"", "timeout": 5 }]
  }
]
```

Хук `hooks/brief-context.mjs` (`SubagentStart`, matcher `planner`): субагент `planner` (Opus, только чтение) получает путь к plan-файлу сессии, где основная сессия записала бриф после grilling, и возвращает текст плана. Основная сессия перезаписывает plan-файл планом и вызывает `ExitPlanMode`. Подключается для крупных задач, чтобы не переключать модель в основной сессии (смена модели сбрасывает кэш). Блок для `settings.json`, вторым элементом в `"SubagentStart"`:

```json
{
  "matcher": "planner",
  "hooks": [{ "type": "command", "command": "node \"<HOME>/.claude/hooks/brief-context.mjs\"", "timeout": 5 }]
}
```

Парный хук, `hooks/require-plan.mjs` (`PreToolUse` на `Agent`): не даёт запустить `tester` и `vue-coder`/`react-coder`/`html-coder`/`react-native-coder`, пока у сессии нет файла плана, то есть пока план не утверждён через `ExitPlanMode`. Причина отказа уходит Claude, и он идёт в plan mode. Поиск файла общий с `plan-context.mjs` (`hooks/find-plan.mjs`). Добавить вторым элементом в `"PreToolUse"`:

```json
{
  "matcher": "Agent|Task",
  "hooks": [{ "type": "command", "command": "node \"<HOME>/.claude/hooks/require-plan.mjs\"", "timeout": 5 }]
}
```

Третий хук, `hooks/quality-check.mjs`: проверки без правки файлов. После `Edit|Write` запускает `prettier --check` и `eslint` по изменённому файлу, в конце хода главного агента (`Stop`) и кодера (`SubagentStop`) `vue-tsc --noEmit` (или `tsc`; для Vite-шаблона с `references` по каждому tsconfig), если в `git status` есть изменённые `.ts`/`.tsx`/`.vue`. Ошибки идут в stderr с кодом 2, и Claude их исправляет; чистый результат ничего не выводит. Проекты без `package.json` или без нужной утилиты в `node_modules/.bin` хук пропускает. Блок для `settings.json`:

```json
"PostToolUse": [
  {
    "matcher": "Edit|Write",
    "hooks": [{ "type": "command", "command": "node \"<HOME>/.claude/hooks/quality-check.mjs\"", "timeout": 60 }]
  }
],
"Stop": [
  {
    "hooks": [{ "type": "command", "command": "node \"<HOME>/.claude/hooks/quality-check.mjs\"", "timeout": 120 }]
  }
],
"SubagentStop": [
  {
    "matcher": "html-coder|vue-coder|react-coder|react-native-coder",
    "hooks": [{ "type": "command", "command": "node \"<HOME>/.claude/hooks/quality-check.mjs\"", "timeout": 120 }]
  }
]
```

`tester` в `SubagentStop` не добавлять: его тесты написаны до кода, и проверка типов на них законно падает.

## Агенты

Вызов: словами в чате («вызови субагента vue-coder: …») или `@agent-<имя>` в терминале. `lead-manager` работает только главным агентом (`claude --agent lead-manager`). Кодеры, `tester` и ревьюер других субагентов не запускают: цикл ревью ведёт `lead-manager` или основная сессия (см. `AGENTS.md`).

| Агент | За что отвечает |
| --- | --- |
| `vue-coder`, `react-coder`, `react-native-coder`, `html-coder` | Реализация под свой стек, минимальный diff, итог `STATUS: IMPLEMENT_DONE`; правки по MR-тредам |
| `tester` | До кода пишет падающие тесты по критериям `[тест]` из плана, для бага — тест, который его воспроизводит; код продукта не трогает. Итог `STATUS: TESTS_RED` или `TESTS_BLOCKED` |
| `git-reviewer` (Opus, только чтение) | Ревью: `internal` (незакоммиченный diff) и `mr-audit` (MR `!N`); отчёт `REVIEW_REPORT` или `STATUS: APPROVED` |
| `pr-creator` | `git push` и `glab mr create` или `gh pr create` (по `git remote`) с русским описанием, только по просьбе (коммитит кодер). Название `<ветка> (in progress)`, `(done)` — по просьбе. В рабочих проектах (`git.dzencode.com`) сразу пишет в MR `@ai-dzencode выполни ревью`, в остальных — только по просьбе |
| `system-architect` (только чтение) | План по архитектуре, брендам, Capacitor, перед крупными изменениями |
| `lead-manager` | Оркестрация: план с критериями приёмки → утверждение → `tester` → кодер → ревью (до 3 раундов) → «Коммитить?» → коммит кодером; push и MR через `pr-creator` по просьбе; сам код не пишет |

## Скиллы

| Скилл | Что делает |
| --- | --- |
| `karpathy-guidelines` | Общие принципы: простота, хирургические правки, критерии проверки |
| `git-review` | Режимы ревью, общий чеклист, аудит MR, правила фикса MR-тредов |
| `gitlab-pr` | Пуш и MR через `glab` или PR через `gh` |
| `vue`, `vueuse` | Справочники по Vue и VueUse |
| `skill-brand-architect`, `skill-capacitor-mobile` | Мультибренд и Capacitor для Quasar-проекта |
| `find-skills` | Поиск и установка скиллов |
| `/new-task` | Опрос (`grill-with-docs`) → план → `tester` → кодер → проверка; ревью, коммит и MR по просьбе. Запускает только пользователь |
| `/new-task-full` | То же через флоу `lead-manager`: с циклом ревью и MR или PR в конце после одного «да». Запускает только пользователь |

## Флоу

1. **Прямой кодер:** `*-coder` → правки → `IMPLEMENT_DONE` → предложение коммита; коммит по явному «да».
2. **Через lead:** план с критериями приёмки → утверждение → `tester` (если есть критерии `[тест]`) → кодер → ревью (до 3 раундов, правки возвращаются тому же кодеру) → «Коммитить?» → коммит кодером; push и MR → `pr-creator` по просьбе.
3. **Ревью локального diff:** `git-reviewer` internal; при прямом вызове кодера — только по явной просьбе, цикл ведёт тот, кто запустил кодера.
4. **Аудит MR:** `git-reviewer` mr-audit `!N` → отчёт; комментарии в GitLab только по просьбе.
5. **Фикс MR-тредов:** `*-coder` + `git-review` (пропуск закрытых и с «не трогаем»).
6. **Создание MR или PR:** `pr-creator`, GitLab или GitHub по `git remote`.
7. **Context7:** кодеры сначала смотрят локальные docs и скиллы, в Context7 идут сами при неясном API (лимит: один `resolve-library-id` и до двух `query-docs`); по просьбе лимит снимается.

## Что не в харнесе

- Скиллы и плагины, поставленные кнопкой в окне приложения, лежат в хранилище приложения. Нужное — скопировать в `skills/`.
- MCP: `~/.claude.json` у каждой машины свой (`claude mcp add --scope user ...`), проектные — `.mcp.json` в проекте.
