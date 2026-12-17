// Файл плана сессии: в plansDirectory (`./plans`) или `~/.claude/plans`, имя оканчивается на id сессии.
// Общий поиск для plan-context.mjs и require-plan.mjs, чтобы они не разошлись.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

export const findPlan = (sid, cwd) => {
  if (!sid) return null;
  for (const dir of [join(cwd || '.', 'plans'), join(homedir(), '.claude', 'plans')]) {
    let names = [];
    try { names = readdirSync(dir); } catch { continue; }
    const name = names.find((n) => n.endsWith(`${sid}.md`));
    if (name) return join(dir, name).replaceAll('\\', '/');
  }
  return null;
};
