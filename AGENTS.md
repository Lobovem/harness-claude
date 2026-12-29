# Глобальные правила (user scope)

Karpathy: state assumptions; ask if unclear. Minimum code; no speculative scope. Surgical diffs only. Multi-step tasks: brief plan + verify steps.

Before coding: read this repo's README, docs, and `package.json` scripts. Do not assume conventions from other projects.

Prefer npm unless the repo uses yarn/pnpm (lockfile). No `any`. Vue/Quasar repos: check VueUse and Quasar before custom helpers.

ESLint, Prettier (`--check`) and types for changed files are checked by the `quality-check` hook (`hooks/quality-check.mjs`): do not rerun them after every edit. Run build, tests and the full pre-commit/MR checks yourself; if the hook is missing from `settings.json`, run the checks yourself.

PR/MR reviews in Russian with line numbers. MR comments only on diff lines.

git commit, push, glab mr create/merge/approve/note — only when I ask; glab approve/merge — only with explicit MR ID/URL. Same for `gh pr` on GitHub. Exception: in work projects (`origin` on `git.dzencode.com`) a new MR gets the AI review comment without a separate request — skill `gitlab-pr`.

Project parameters (test command and folder, lint/build scripts, GitLab or GitHub) come from the repo, never from this file or another project.

Tests first: plans list acceptance criteria marked `[тест]` or `[вручную]`. In the `agent-lead-manager` flow `agent-test-writer` writes failing tests for `[тест]` before the coder; when a coder is called directly — only on my explicit request. Coders make these tests pass and never edit, skip or delete them; a test that looks wrong is reported, not changed.

Review loop: in the `agent-lead-manager` flow `agent-reviewer` runs after every coder; when a coder is called directly — only on my explicit request. The loop coder → `agent-reviewer` → fixes by the same coder → review is run by whoever started the coder (`agent-lead-manager` or the main session), until `STATUS: APPROVED`, max 3 rounds. Coders, `agent-test-writer` and the reviewer do not start other subagents.

Subagents report in Russian; do not translate markers `STATUS: TESTS_RED`, `STATUS: TESTS_BLOCKED`, `STATUS: IMPLEMENT_DONE`, `STATUS: APPROVED`, `REVIEW_REPORT`. A coder never approves itself.
