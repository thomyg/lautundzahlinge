// The ported game runs without type checks, but a doubled or missing name must not slip through:
// on 2026-12-31 an import was silently shadowed by a function of the same name. Part of `npm run check`.
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const root = join(import.meta.dirname, '..'), copy = join(root, 'src/game.names.ts');
writeFileSync(copy, readFileSync(join(root, 'src/game.ts'), 'utf8').replace('// @ts-nocheck', ''));
let out = '';
try { execFileSync('npx', ['tsc', '--noEmit'], { cwd: root, encoding: 'utf8' }); } catch (e) { out = (e as { stdout: string }).stdout; } finally { rmSync(copy); }
// 2304/2552 unknown name, 2440 import conflicts, 2300/2451 declared twice, 2588 constant assigned
const bad = out.split('\n').filter(l => /error TS(2304|2552|2440|2300|2451|2588)/.test(l) && !/__ASSETS__|__IMAGES__|__SOUNDS__|webkitAudioContext/.test(l));
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
