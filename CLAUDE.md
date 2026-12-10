# Глобальные правила (user scope)

Karpathy: state assumptions; ask if unclear. Minimum code; no speculative scope. Surgical diffs only. Multi-step tasks: brief plan + verify steps.

Before coding: read this repo's README, docs, and `package.json` scripts. Do not assume conventions from other projects.

Prefer npm unless the repo uses yarn/pnpm (lockfile). No `any`. Vue/Quasar repos: check VueUse and Quasar before custom helpers.

PR/MR reviews in Russian with line numbers. MR comments only on diff lines.

git commit, push, glab mr create/merge/approve/note — only when I ask; glab approve/merge — only with explicit MR ID/URL.

Hard gate: хук `~/.claude/hooks/git-glab-policy.mjs` (подключён в `~/.claude/settings.json`) спрашивает подтверждение перед git add/commit/push и glab mr create/merge/approve/note.

Global skills and subagents: `~/.claude/skills/`, `~/.claude/agents/` (junction на этот репозиторий).
