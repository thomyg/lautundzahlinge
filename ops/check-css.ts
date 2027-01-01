// Twice a new scene used a class name that already meant something else: `.good` moved a box, `.flash` made a picture flicker
// (2026-12-31). The newer scenes style only inside their own id; here their class names are held against the global ones.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const root = join(import.meta.dirname, '..'), css = readFileSync(join(root, 'src/style.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const selectors = [...css.matchAll(/([^{}@]+)\{/g)].flatMap(m => m[1]!.replace(/\([^)]*\)/g, '').split(',')).map(s => s.trim());
const global = new Set(selectors.filter(s => /^\.[\w-]+(::?[\w-]+)?$/.test(s)).map(s => s.replace(/::?[\w-]+$/, '').slice(1)));
const shared = new Set(['round', 'big', 'stars', 'bar', 'star', 'photo', 'pile', 'resting', 'pressed', 'on', 'num', 'mon', 'bite']); // meant to be the same everywhere
const bad: string[] = [];
for (const [file, id] of [['look', 'look'], ['twist', 'twist'], ['slide', 'slide'], ['letter', 'letter'], ['abacus', 'abacus'], ['ear', 'ear'], ['line', 'line_'], ['hunt', 'hunt'], ['cake', 'cake'], ['duo', 'duo'], ['pup', 'pup']] as const) {
  const code = readFileSync(join(root, `src/${file}.ts`), 'utf8');
  const used = new Set([...code.matchAll(/class="([^"$]*)/g), ...code.matchAll(/classList\.(?:add|toggle|replace)\(([^)]*)\)/g), ...code.matchAll(/className = '([^']*)'/g)].flatMap(m => m[1]!.match(/[a-z][\w-]*/g) ?? []));
  for (const c of used) if (global.has(c) && !shared.has(c)) bad.push(`#${id} uses .${c}, which has a meaning everywhere`);
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
