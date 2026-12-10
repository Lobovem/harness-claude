// SubagentStart: если у этой сессии есть файл плана (plansDirectory, имя оканчивается на id сессии),
// добавляем субагенту указание прочитать его первым. Без плана выводим ничего.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

try {
  const { session_id: sid, cwd } = JSON.parse(readFileSync(0, 'utf8'));
  if (!sid) process.exit(0);
  for (const dir of [join(cwd || '.', 'plans'), join(homedir(), '.claude', 'plans')]) {
    let names = [];
    try { names = readdirSync(dir); } catch { continue; }
    const name = names.find((n) => n.endsWith(`${sid}.md`));
    if (!name) continue;
    const path = join(dir, name).replaceAll('\\', '/');
    process.stdout.write(JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'SubagentStart',
        additionalContext: `Файл плана этой сессии: ${path}. Первым действием прочитай его (Read) и работай строго по нему; ревьюер сверяет diff с каждым пунктом плана.`,
      },
    }));
    break;
  }
} catch {
  // Контекст необязателен: при ошибке молча не добавляем ничего.
}
