// PostToolUse (Edit|Write): prettier --check и eslint по изменённому файлу.
// Stop (главный агент) и SubagentStop (кодеры): vue-tsc --noEmit (или tsc), если в рабочем дереве есть изменённые .ts/.vue.
// Только проверки, ничего не переписываем. Ошибки идут в stderr с кодом 2 — Claude их видит и чинит.
// Тихо пропускаем, если в проекте нет package.json или нужной утилиты в node_modules/.bin.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, extname } from 'node:path';
import { spawnSync } from 'node:child_process';

const FORMAT = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.vue', '.scss', '.css', '.json', '.md']);
const LINT = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.vue']);
const TYPED = /\.(ts|tsx|vue)$/;

// Vite-шаблон: корневой tsconfig только ссылается на tsconfig.app.json и т.п., тогда проверяем каждый
function tscProjects(root) {
  try {
    const { references = [], files, include } = JSON.parse(readFileSync(join(root, 'tsconfig.json'), 'utf8').replace(/^\uFEFF/, '').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, ''));
    if (references.length && !include && files?.length === 0) return references.map((r) => r.path);
  } catch {
    // нет tsconfig.json или он не разбирается: проверяем корневой как есть
  }
  return ['.'];
}

function findRoot(from) {
  for (let dir = from; ; dir = dirname(dir)) {
    if (existsSync(join(dir, 'package.json'))) return dir;
    if (dirname(dir) === dir) return null;
  }
}

function run(root, tool, args) {
  const bin = join(root, 'node_modules', '.bin', tool + (process.platform === 'win32' ? '.cmd' : ''));
  if (!existsSync(bin)) return null;
  // Куча по умолчанию (~4 ГБ) на больших Vue-проектах падает в vue-tsc с «heap out of memory»: поднимаем до 8 ГБ, если лимит не задан
  const nodeOptions = /--max-old-space-size/.test(process.env.NODE_OPTIONS || '') ? process.env.NODE_OPTIONS : `${process.env.NODE_OPTIONS || ''} --max-old-space-size=8192`.trim();
  const r = spawnSync(bin, args, { cwd: root, encoding: 'utf8', shell: process.platform === 'win32', timeout: 110_000, env: { ...process.env, NODE_NO_WARNINGS: '1', NODE_OPTIONS: nodeOptions } });
  return r.status === 0 ? null : `${tool} ${args.join(' ')}\n${(r.stdout + r.stderr).trim()}`;
}

function fail(problems) {
  const text = problems.filter(Boolean).join('\n\n');
  if (!text) return;
  process.stderr.write(text.slice(0, 6000));
  process.exit(2);
}

try {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  const root = findRoot(input.cwd || process.cwd());
  if (!root) process.exit(0);

  if (input.hook_event_name === 'Stop' || input.hook_event_name === 'SubagentStop') {
    if (input.stop_hook_active) process.exit(0); // уже возвращали ошибки в этом ходе: не зацикливаемся
    const changed = spawnSync('git', ['status', '--porcelain', '-uall'], { cwd: root, encoding: 'utf8' }).stdout || '';
    if (!changed.split('\n').some((l) => TYPED.test(l.trim()))) process.exit(0);
    const tool = existsSync(join(root, 'node_modules/.bin/vue-tsc')) ? 'vue-tsc' : 'tsc';
    fail(tscProjects(root).map((project) => run(root, tool, ['--noEmit', '-p', project])));
  } else {
    const file = input.tool_input?.file_path;
    const ext = file ? extname(file) : '';
    if (!file || !existsSync(file) || file.includes('node_modules')) process.exit(0);
    fail([
      FORMAT.has(ext) ? run(root, 'prettier', ['--check', file]) : null,
      LINT.has(ext) ? run(root, 'eslint', [file]) : null,
    ]);
  }
} catch {
  // Проверка необязательна: при сбое самого хука не мешаем работе.
}
