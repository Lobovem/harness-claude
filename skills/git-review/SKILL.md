---
name: git-review
description: Review playbook for agent-reviewer — internal uncommitted diff (REVIEW_REPORT) and external GitLab MR audit. MR thread fixes are done by coders (see MR thread fix section). Use when reviewing code or MRs.
---

# Code review

## Режимы (один субагент `agent-reviewer`)

| Режим              | Когда                      | Команда / prompt                                      |
| ------------------ | -------------------------- | ----------------------------------------------------- |
| **internal**       | Локальный diff: в flow `agent-lead-manager` после каждого кодера, иначе по явной просьбе | Agent agent-reviewer: «internal, uncommitted diff» / `@agent-agent-reviewer` |
| **mr-audit**       | Ревью чужого MR в GitLab (явный режим)        | Agent agent-reviewer: «mr-audit MR !N» / `@agent-agent-reviewer`                            |
| **mr-fix-threads** | Пофиксить открытые треды (явный режим)        | **agent-coder-\***, не reviewer (см. ниже)                                             |

Reviewer **readonly** — не правит файлы репозитория.

---

## Что проверять (общее, для internal и mr-audit)

1. **Правила репо**: если есть `.ai/review.md` или `AGENTS.md` — прочитать до ревью; они дополняют общие и приоритетнее.
2. **Объём**: замечания только к изменённым строкам (окружающий код читать можно). internal: `git status --porcelain` + `git diff HEAD` + чтение untracked-файлов. Ревью ветки: целевая ветка через `git merge-base`, не «всегда develop», diff трёхточечный `git diff <target>...HEAD`; чужие merge/bot-коммиты в диапазоне → спросить, что ревьюить. mr-audit: `glab mr diff`.
3. **Проверять, а не предполагать**: «не используется» / «дубль» — сначала `grep`.
4. **Приоритеты**: Блокер / Важно / Мелочь, мелочи одним блоком. В mr-audit: Блокер+Важно → «Критические», Мелочь → «Стиль», идеи → «Предложения».
5. **Что искать**:
   - секреты в коде, сырой HTML, `target="_blank"` без `rel`;
   - необработанные ошибки в async, гонки запросов, лоадер не сбрасывается при ошибке;
   - подписки и таймеры без отписки;
   - лишняя работа на каждый рендер, вложенные циклы по большим массивам;
   - дубли существующего кода, мёртвый и закомментированный код;
   - `any`, отладочные `console.log`;
   - удалённые и заменённые строки: что они защищали (проверка, обработка ошибки, тест) и где это теперь; если нигде — замечание;
   - изменённые функции: найти `grep` все места вызова и проверить, что их не сломали новые параметры, результат или порядок;
   - к каждому замечанию об ошибке — пример: при каких данных или действиях что пойдёт не так; нет примера — это вопрос к автору (п. 7), а не замечание.
6. **Чего не делать**: не предлагать большие рефакторинги, новые библиотеки, миграцию стека; не ревьюить lockfile, `dist`, автогенерированные файлы, чисто форматирующие правки.
7. **Вопросы к автору**: чего не видно из кода — спрашивать, не додумывать.
8. **Формат замечания**: `файл:строка`, что не так, почему, как исправить; в конце 2–3 пункта «что хорошо».

---

## Internal (uncommitted diff)

Кто запускает reviewer и как идёт цикл до **STATUS: APPROVED** — см. `AGENTS.md`. Файлы не правишь: только отчёт.

### agent-reviewer checklist (internal)

Сначала общий раздел «Что проверять» выше, затем:

1. Repo `lint` / `typecheck` / `test` from `package.json` — **без** `--fix`; `format` только в режиме check (`--check`), иначе пропустить: ревьюер файлы не меняет.
2. Every point of the plan file (path in the prompt or in the start context from the `plan-context` hook, if given) is present in the diff; nothing outside the plan. Every `[тест]` criterion has a test that would fail without the change; a missing, skipped or weakened test is a Блокер (unless the plan or the prompt says the user agreed to go without tests).
3. Match **this repo’s** conventions (README, docs).
4. Surgical, minimal scope.
5. **REVIEW_REPORT** (пункты **на русском**, path + строка) or **STATUS: APPROVED**.

**Без** `glab` в режиме internal.

---

## External MR audit (agent-reviewer, mr-audit)

1. `git fetch origin`
2. `glab mr view <ID>` — ветка, URL
3. `glab mr diff <ID>` — scope = diff only
4. Отчёт на русском, нумерация, **только строки из diff**:

**Критические:** [№] - **[path]** | **Строка [N]**: …

**Стиль:** [№] - **[path]** | **Строка [N]**: …

**Предложения:** [№] - **[path]**: …

5. По запросу — inline: `glab mr note create <ID> --file … --line … -m "…"`

Reviewer **не** фиксит код и **не** resolve треды в этом режиме (только audit + комменты).

---

## MR thread fix (agent-coder-\*, не agent-reviewer)

Задача: «пофикси треды MR !N» → **agent-coder-html** / **agent-coder-vue** / …

### Источник правды

1. `git fetch origin`
2. `glab mr view <ID>` — checkout/pull **source branch** MR при необходимости
3. `glab mr note list <ID> -F json` — **все** discussions, **все** notes (replies)

Не опираться на текст ревью из чата. Тред **удалён** в GitLab → skip.

### Skip (не править, не resolve)

**Сначала** прочитать **каждый** `notes[]` в discussion (не только первый DiffNote). Reply автора/ревьюера важнее исходного замечания.

- Discussion **`resolved: true`** — уже закрыт, skip
- Тред **удалён** в GitLab — skip
- **Любой reply** с отказом от правки (waiver) → **skip целиком** для этого discussion:
  - «не надо фиксить», «не трогать», «не править», «можно не фиксить»
  - «оставил так», «оставляем так», «оставить как есть», «так и надо», «так задумано»
  - «**Ссылки не трогаем**», «**пока так и оставляем**» (и аналоги про URL/href/storeUrl)
  - «wontfix», «as is», «lgtm» (RU/EN, регистр не важен)
- **`resolvable: false`**, только инфо (squash, CI) — skip без явной просьбы менять код

**Запрещено** при waiver: менять код «по смыслу первого коммента», **`glab mr note resolve`** для этого треда. В отчёте: **skip | waiver: «…»**.

Если в треде несколько тем (например blurb + ссылка), а waiver только про часть — **не трогать** то, что пользователь исключил; остальное — только если в reply **явно** попросили исправить.

### Fix + resolve

- **`resolved: false`**, diff-note, **нет** waiver-reply → surgical fix **строго** по первому review-note (не расширять scope)
- **`glab mr note resolve <ID> <prefix>`** — **только** после реального fix в коде для **этого** треда
- Copy/тексты: `git show origin/<source_branch>:<path>` — **не выдумывать**

### Отчёт coder (русский)

Таблица: discussion prefix | fix / skip / resolved | файл | причина skip.

После MR thread fix — internal review (**Agent agent-reviewer internal**) **только** если user явно попросил ревью.
