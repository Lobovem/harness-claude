# harness-claude

Источник правды для глобальных скиллов и субагентов Claude (user scope). Форк `harness-cursor`, дальше живут отдельно.

| В репозитории | Подключено как |
| --- | --- |
| `skills/` | `~/.claude/skills` (junction) |
| `agents/` | `~/.claude/agents` (junction) |
| `CLAUDE.md` | `~/.claude/CLAUDE.md` (копия или symlink, нужен Developer Mode) |
| `settings.hooks.example.json` | вручную влить в `~/.claude/settings.json` |

Что отличается от Cursor: у агентов `model: sonnet|inherit`, `tools:` вместо `readonly`, `skills:` для предзагрузки; субагент вызывается инструментом **Agent** или через `@agent-<имя>`, а не `/имя`; `lead-manager` как главный агент: `claude --agent lead-manager`; хуки в формате `PreToolUse`.
Скиллы из окна «Плагины» приложения (коннекторы, Ponytail) сюда не входят.
# harness-claude
