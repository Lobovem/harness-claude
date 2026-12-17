---
name: grill-with-docs
description: A relentless interview to sharpen a plan or design, which also creates docs (ADR's and glossary) as we go.
disable-model-invocation: true
---

Call the Skill tool twice, for "grilling" and "domain-modeling".

When the grilling frontier is empty and the user confirms shared understanding, call EnterPlanMode, write the implementation plan from the settled decisions (files, steps, verification), then call ExitPlanMode for the user's approval. Do not start coder subagents before the plan is approved: the approved plan file in `plansDirectory` is what `hooks/plan-context.mjs` passes to them, and `hooks/require-plan.mjs` blocks coders without it.
