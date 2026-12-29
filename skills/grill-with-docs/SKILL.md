---
name: grill-with-docs
description: A relentless interview to sharpen a plan or design, which also creates docs (ADR's and glossary) as we go.
disable-model-invocation: true
---

Call the Skill tool twice, for "grilling" and "domain-modeling".

When the grilling frontier is empty and the user confirms shared understanding, call EnterPlanMode and write a brief into the plan file first (goal, settled decisions, constraints and needed `docs/agent-rules/*`, found facts, out of scope, verification, open questions).

- Simple task: turn the brief into the implementation plan yourself (files, steps, acceptance criteria marked `[тест]` / `[вручную]`, project test command and folder, verification), then call ExitPlanMode for the user's approval.
- Large task (more than 2-3 open architectural forks): call the `agent-planner` subagent (Opus). The `brief-context.mjs` hook gives it the plan file path. Overwrite the plan file with the plan it returns, then call ExitPlanMode.

Do not start `agent-test-writer` or coder subagents before the plan is approved: the approved plan file in `plansDirectory` is what `hooks/plan-context.mjs` passes to them, and `hooks/require-plan.mjs` blocks coders without it.
