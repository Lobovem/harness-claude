---
name: gitlab-pr
description: Create GitLab merge requests (glab) or GitHub pull requests (gh), chosen by the git remote. Use when user asks for MR, PR, push, glab or gh pr commands. Commits are made by the coder, not here.
---

# GitLab MR / GitHub PR

## Host

`git remote get-url origin` decides, never assume:

- `github.com` → `gh`;
- any other host → the CLI that is logged in to it (`glab auth status`, `gh auth status`): self-hosted GitLab → `glab`, GitHub Enterprise → `gh`. Neither → stop and ask.

Everything below applies to both; only the commands differ.

## Safety

- `glab mr approve` / `merge`, `gh pr review --approve` / `merge` — only with explicit ID/URL from user. No auto-approve after creating MR.

## MR text

- Title: exactly `<source branch> (in progress)`, e.g. `feature/76142 (in progress)`. Nothing else in the title. It stays `(in progress)` after new pushes and review fixes; change it to `<source branch> (done)` only when the user says the MR is done (`glab mr update <ID> --title "..."` / `gh pr edit <ID> --title "..."`).
- Body: Russian, short — `### Что сделано` with 2–5 bullets of what changed and why, one line each. No tables, metrics, step-by-step or file-by-file details.
- Body source: the plan file (`plans/*.md` — path from the prompt or from the plan-context hook). «Зачем» — from its Context, bullets — from its change list. Check against `git log <target>..HEAD --oneline`: keep only what landed in commits. No plan file → write from the commits and the diff.
- No dumping `git log` into description.
- No bare `glab mr create --fill` / `gh pr create --fill`.

## Flow

1. `git status` (the commit already exists — the coder makes it)
2. `git push -u origin <branch>`
3. Create (+ `--reviewer <username>`):
   - GitLab: `glab mr create --target-branch <target> --title "<branch> (in progress)" --description "..."`
   - GitHub: `gh pr create --base <target> --head <branch> --title "<branch> (in progress)" --body "..."`
   - Target branch — the one the user named, else the branch the source was created from; don't ask when it is found. Never `develop`/`main` by default.
     - `git reflog show --format=%gs <branch>`, last line `branch: Created from <X>`.
     - `<X>` is `HEAD` or a hash → `git reflog --format=%gs`, the oldest `checkout: moving from <X> to <branch>`.
     - Strip `origin/`. No answer, `<X>` is the source branch itself or not a branch on origin (`git ls-remote --heads origin <X>`) → ask.
     - Name the chosen target in the reply with the URL.
   - Reviewer — only as the user named them in this request. Reviewer not named → create without reviewer. Reviewer named by full name → GitLab: find the username via `glab api "projects/<id>/members/all?query=<name>"`; GitHub: ask for the username.
4. AI review comment — see below.
5. Return URL; wait.

## AI review comment

Command: `glab mr note create <ID> --resolvable=false -m "@ai-dzencode выполни ревью"` (exact text; an ordinary comment, not a thread that can block the merge).

- Work project (`origin` host is `git.dzencode.com`): post it once right after creating the MR, without asking in chat. Not again after later pushes, unless the user asks.
- Any other host (personal project): never on your own. Only when the user asks («напиши коммент, выполни ревью»), same text; GitHub: `gh pr comment <ID> --body "@ai-dzencode выполни ревью"`.
- User asks for it on an existing MR → post it there; MR not named → the open MR of the current branch.

## Merge (if user orders)

GitLab: `glab mr approve <ID>`, then `glab mr merge <ID>`; GitHub: `gh pr merge <ID>`. Flags per team; confirm ID if ambiguous.

## Fix MR review threads

`agent-coder-*` only — skill `git-review` → «MR thread fix». Not agent-reviewer.
