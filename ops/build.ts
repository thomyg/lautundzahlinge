// Everything into dist/: the game, the parents' page, pictures and sounds under an address that changes with their content.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..'), dist = join(root, 'dist'), hash = createHash('sha256');
const names = (dir: string, ext: string) => readdirSync(join(root, 'assets', dir)).filter(f => f.endsWith(ext)).map(f => f.slice(0, -ext.length).normalize('NFC')).sort();
const images = names('img', '.avif'), sounds = names('sound', '.mp3');
for (const d of ['src', 'assets/img', 'assets/sound']) for (const f of readdirSync(join(root, d)).sort()) hash.update(f).update(readFileSync(join(root, d, f)));
const version = hash.digest('hex').slice(0, 10), at = `/a/${version}`, out = join(dist, 'a', version);
rmSync(dist, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
await build({ entryPoints: [join(root, 'src/game.ts'), join(root, 'src/parents.ts')], bundle: true, minify: !process.env.LAUTLINGE_DEBUG, format: 'esm', target: ['safari16', 'chrome110'], outdir: out, legalComments: 'none',
  define: { __ASSETS__: JSON.stringify(at), __IMAGES__: JSON.stringify(images), __SOUNDS__: JSON.stringify(sounds) } });
cpSync(join(root, 'assets/img'), join(out, 'img'), { recursive: true }); cpSync(join(root, 'assets/sound'), join(out, 'sound'), { recursive: true });
for (const f of ['src/style.css', 'src/parents.css', 'assets/andika.woff2']) cpSync(join(root, f), join(out, f.split('/').pop()!));
for (const f of ['icon-192.png', 'icon-512.png']) if (existsSync(join(root, 'assets', f))) cpSync(join(root, 'assets', f), join(dist, f));
for (const f of ['index.html', 'eltern.html']) writeFileSync(join(dist, f), readFileSync(join(root, 'src', f), 'utf8').replaceAll('%ASSETS%', at));
cpSync(join(root, 'src/manifest.webmanifest'), join(dist, 'manifest.webmanifest'));
const all = ['/', '/api/config', '/manifest.webmanifest', '/icon-192.png', ...['game.js', 'style.css', 'andika.woff2', ...images.map(i => `img/${i}.avif`), ...sounds.map(s => `sound/${encodeURIComponent(s)}.mp3`)].map(f => `${at}/${f}`)];
writeFileSync(join(dist, 'sw.js'), readFileSync(join(root, 'src/sw.js'), 'utf8').replace('%VERSION%', version).replace("'%ALL%'", JSON.stringify(all)));
writeFileSync(join(dist, 'VERSION'), version);
console.log('built', version, images.length, 'pictures', sounds.length, 'sounds');
