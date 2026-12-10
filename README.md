# harness-claude

Источник правды для глобальных скиллов и субагентов Claude. Git-репозиторий, одинаков на Windows и macOS.

Что-то добавили в `skills/` или `agents/` — Claude видит сразу (папки `~/.claude/skills|agents` — ссылки на репозиторий).

## Подключение на новой машине (один раз)

Windows (cmd), путь к репозиторию свой:

```bat
mklink /J "%USERPROFILE%\.claude\skills" "D:\Work\harness-claude\skills"
mklink /J "%USERPROFILE%\.claude\agents" "D:\Work\harness-claude\agents"
mklink /J "%USERPROFILE%\.claude\hooks" "D:\Work\harness-claude\hooks"
mklink "%USERPROFILE%\.claude\CLAUDE.md" "D:\Work\harness-claude\CLAUDE.md"
```

(`CLAUDE.md` как symlink требует Developer Mode; без него — копия: `copy /Y` после каждой правки.)

macOS:

```bash
ln -s ~/Work/harness-claude/skills ~/.claude/skills
ln -s ~/Work/harness-claude/agents ~/.claude/agents
ln -s ~/Work/harness-claude/hooks ~/.claude/hooks
ln -s ~/Work/harness-claude/CLAUDE.md ~/.claude/CLAUDE.md
```

Если в `~/.claude` уже есть такая папка или файл — удалить перед ссылкой.

## Безопасность: хук (в `~/.claude/settings.json` на каждой машине)

Скрипт `hooks/git-glab-policy.mjs` спрашивает подтверждение перед `git add/commit/push` и `glab mr create/merge/approve/note`. Добавить в `settings.json`, заменив `<HOME>` на свой домашний путь (`C:/Users/имя` или `/Users/имя`). Нужен `node` в PATH.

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

## Что не в харнесе

- Скиллы и плагины, поставленные кнопкой в окне приложения, лежат в хранилище приложения. Нужное — скопировать в `skills/`.
- MCP: `~/.claude.json` у каждой машины свой (`claude mcp add --scope user ...`), проектные — `.mcp.json` в проекте.

## Отличия от Cursor

У агентов `model: sonnet|inherit`, `tools:` вместо `readonly`, `skills:` для предзагрузки; субагент вызывается инструментом **Agent** или `@agent-<имя>`; `lead-manager` как главный агент: `claude --agent lead-manager`.
