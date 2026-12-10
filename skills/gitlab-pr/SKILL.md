---
name: gitlab-pr
description: Create GitLab merge requests with glab (push + mr create). Use when user asks for MR, push, or glab commands. Commits are made by the coder, not here.
---

# GitLab MR (glab)

## Safety

- `glab mr approve` / `merge` — only with explicit ID/URL from user. No auto-approve after creating MR.

## MR text

- Title: English. Body: Russian (`### Задача`, `### Изменения`).
- No dumping `git log` into description.
- No bare `glab mr create --fill`.

## Flow

1. `git status` (the commit already exists — the coder makes it)
2. `git push -u origin <branch>`
3. `glab mr create --title "..." --description "..."`
4. Return URL; wait.

## Merge (if user orders)

`glab mr approve <ID>` then merge per team flags; confirm ID if ambiguous.

## Fix MR review threads

`*-coder` only — skill `code-review` → «MR thread fix». Not git-reviewer.
