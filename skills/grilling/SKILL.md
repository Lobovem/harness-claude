---
name: grilling
description: Grill the user relentlessly about a plan, decision, or idea. Use when the user wants to stress-test their thinking, or uses any 'grill' trigger phrases.
---

Interview the user relentlessly until you reach a shared understanding. Map this as a **design tree**: every decision branches into the decisions that hang off it.

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are already settled: the questions you can ask _now_ without guessing at answers you haven't heard yet. Ask the whole frontier in one round and give your recommended answer to each question. Then wait for the user's answers before the next round.

Ask every round through the `AskUserQuestion` tool, not as a numbered list in chat.

- One decision per question, up to 4 questions per call. A frontier larger than 4 goes in several calls in a row.
- 2-4 concrete options per question. The recommended one goes first, with "(Recommended)" in its label; each description says what the choice leads to. Use `multiSelect` when options can be combined.
- The user may see only the dialog: put the needed context and found facts into the question itself. Write in the user's language.
- Do not add an "Other" option: the tool adds free-text input itself. Treat a free-text answer as a decision, or ask again if it is unclear.
- Ask in chat only when the answer cannot be reduced to options (a link, a text, a long description) or the tool is unavailable. Then use the chat format below.
- Confirm the shared understanding the same way: a short summary of decisions in chat, then one question.

Chat format (fallback only), with numbered questions:

```
❓ **Q1** - **<question title>**: <question body, might be multiple paragraphs, including multiple choices>

➡️ <your recommended answer>

---

❓ **Q2** - **<question title>**: <question body, might be multiple paragraphs, including multiple choices>

➡️ <your recommended answer>
```

In the chat format, word each question so "yes" accepts your recommended answer.

Each round the user answers reshapes the tree: settled decisions push the frontier outward and unblock questions that depended on them. Recompute the frontier and ask the next round. A question whose answer depends on another question still open in this round belongs to a _later_ round, not this one.

Finding _facts_ is your job, never the user's. When a frontier question needs a fact from the environment (filesystem, tools, etc.), dispatch a sub-agent with a fresh context window to find it; don't ask the user for anything you could look up yourself. The _decisions_ are the user's: put each to them and wait.

The session is done when the frontier is empty: every branch of the design tree visited, every fact looked up, nothing left silently assumed. Do not act on it until the user confirms you have reached a shared understanding.
