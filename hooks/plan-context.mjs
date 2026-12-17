// SubagentStart: если у этой сессии есть файл плана (plansDirectory, имя оканчивается на id сессии),
// добавляем субагенту указание прочитать его первым. Без плана выводим ничего.
import { readFileSync } from 'node:fs';
import { findPlan } from './find-plan.mjs';

try {
  const { session_id: sid, cwd } = JSON.parse(readFileSync(0, 'utf8'));
  const path = findPlan(sid, cwd);
  if (path) {
    process.stdout.write(JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'SubagentStart',
        additionalContext: `Файл плана этой сессии: ${path}. Первым действием прочитай его (Read) и работай строго по нему; ревьюер сверяет diff с каждым пунктом плана.`,
      },
    }));
  }
} catch {
  // Контекст необязателен: при ошибке молча не добавляем ничего.
}
