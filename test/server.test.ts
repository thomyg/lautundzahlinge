import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import type { AddressInfo } from 'node:net';
import { start } from '../server/serve.ts';
import { DEFAULTS } from '../src/words.ts';

const data = mkdtempSync(join(tmpdir(), 'lautlinge-')), server = await start({ web: join(import.meta.dirname, '../src'), data, port: 0 });
const at = `http://127.0.0.1:${(server.address() as AddressInfo).port}`, own = { origin: at };
after(() => { server.close(); server.closeAllConnections(); rmSync(data, { recursive: true }); });
const put = (x: unknown, headers: Record<string, string> = own) => fetch(at + '/api/config', { method: 'PUT', headers, body: JSON.stringify(x) });

test('settings are kept, wrong ones and foreign pages are refused', async () => {
  assert.equal((await put({ ...DEFAULTS, words: [{ w: 'löwe', beats: 2, evil: 1 }] })).status, 200);
  assert.deepEqual(JSON.parse(readFileSync(join(data, 'config.json'), 'utf8')).words, [{ w: 'löwe', beats: 2 }]);
  for (const bad of [{}, { ...DEFAULTS, words: [{ w: 'zwei wörter' }] }, { ...DEFAULTS, heroes: [] }, { ...DEFAULTS, words: [{ w: 'ab', photo: '../x' }] }]) assert.equal((await put(bad)).status, 400);
  assert.equal((await put(DEFAULTS, { origin: 'https://evil.example' })).status, 403); assert.equal((await put(DEFAULTS, {})).status, 403);
});
test('a photo comes back, anything else is refused', async () => {
  const jpg = new Uint8Array([0xff, 0xd8, 1, 2, 3]), { photo } = await (await fetch(at + '/api/photo', { method: 'POST', headers: own, body: jpg })).json() as { photo: string };
  assert.deepEqual(new Uint8Array(await (await fetch(`${at}/data/photo/${photo}`)).arrayBuffer()), jpg);
  assert.equal((await fetch(at + '/api/photo', { method: 'POST', headers: own, body: '<svg>' })).status, 400);
});
test('a recording is trimmed, stored as mp3 and can be taken back', async () => {
  const wav = execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=f=300:d=1', '-af', 'adelay=1500,apad=pad_dur=1.5', '-f', 'wav', '-']), url = at + '/api/sound/' + encodeURIComponent('w_bär');
  const sounds = await (await fetch(url, { method: 'POST', headers: own, body: wav })).json() as Record<string, number>; assert.ok(sounds['w_bär']);
  const length = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', join(data, 'sound', 'w_bär.mp3')], { encoding: 'utf8' })); assert.ok(length > 0.9 && length < 1.4, String(length));
  const make = (src: string) => execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', src, '-af', 'adelay=700,apad=pad_dur=0.7', '-f', 'wav', '-']) as Buffer<ArrayBuffer>, post = async (b: BodyInit) => (await fetch(url, { method: 'POST', headers: own, body: b })).status;
  assert.equal(await post(make('anoisesrc=a=0.02:d=0.06')), 200, 'a short soft sound like t'); assert.equal(await post(make('anullsrc=d=1')), 400, 'silence'); assert.equal(await post('noise'), 400);
  await fetch(url, { method: 'DELETE', headers: own }); assert.equal(existsSync(join(data, 'sound', 'w_bär.mp3')), false);
  assert.equal((await fetch(at + '/api/sound/' + encodeURIComponent('../x'), { method: 'POST', headers: own, body: wav })).status, 400);
});
test('nothing outside the folders is served', async () => { for (const p of ['/..%2fpackage.json', '/data/photo/..%2fconfig.json', '/data/sound/..%2fconfig.json']) assert.equal((await fetch(at + p)).status, 404, p); });
test('the guest is always there', async () => { const c = await (await put({ ...DEFAULTS, heroes: [{ id: 'kind1', name: 'Mia', figure: 'girl' }] })).json() as typeof DEFAULTS; assert.deepEqual(c.heroes.map(h => h.id), ['kind1', 'gast']); });
test('a save is kept, an older one does not overwrite it, a reset does, strangers have none', async () => {
  const write = async (id: string, x: unknown) => (await fetch(`${at}/api/save/${id}/abc`, { method: 'PUT', headers: own, body: JSON.stringify(x) })).status, read = async () => ((await (await fetch(at + '/api/saves')).json()) as any)['gast/abc'];
  assert.equal(await write('gast', { t: 100, s: { lvl: 3, 'n:ä': 2, 'mix:4_7': 1 } }), 200); assert.equal(await write('gast', { t: 50, s: { lvl: 0 } }), 409); assert.equal((await read()).s.lvl, 3);
  assert.equal(await write('gast', { t: 200, s: {} }), 200); assert.deepEqual(await read(), { t: 200, s: {} });
  assert.deepEqual(await (await fetch(at + '/api/before')).json(), ['gast']); await fetch(at + '/api/before/gast', { method: 'POST', headers: own }); assert.equal((await read()).s.lvl, 3); assert.deepEqual(await (await fetch(at + '/api/before')).json(), []);
  const kept = (await fetch(`${at}/api/save/gast/abc?keep=1`, { method: 'PUT', headers: own, body: JSON.stringify({ t: 8e15, s: { lvl: 9 } }) })).status; assert.equal(kept, 200); assert.deepEqual(await (await fetch(at + '/api/before')).json(), ['gast'], 'a new start keeps a copy as well');
  assert.equal(await write('fremd', { t: 1, s: {} }), 400); assert.equal(await write('gast', { t: 9e15, s: { a: 'x' } }), 400);
});
test('the door to the home network lets one play and save, nothing more, and only the Pi in', async () => {
  const d = mkdtempSync(join(tmpdir(), 'lautlinge-')), web = join(import.meta.dirname, '../src'), a = await start({ web, data: d, port: 0, door: { port: 45961, from: '127.0.0.1' } }), b = await start({ web, data: d, port: 0, door: { port: 45962, from: '10.9.9.9' } });
  const door = 'http://127.0.0.1:45961', headers = { origin: door }, code = async (p: string, o: RequestInit = {}) => (await fetch(door + p, { headers, ...o })).status;
  assert.equal(await code('/'), 200); assert.equal(await code('/api/config'), 200); assert.equal(await code('/api/save/gast/abc', { method: 'PUT', body: '{"t":5,"s":{"lvl":1}}' }), 200);
  for (const [p, o] of [['/eltern', {}], ['/eltern.html', {}], ['/%65ltern', {}], ['/api/before', {}], ['/api/config', { method: 'PUT', body: '{}' }], ['/api/photo', { method: 'POST', body: 'x' }], ['/api/sound/w_x', { method: 'DELETE' }], ['/api/before/gast', { method: 'POST' }]] as const) assert.equal(await code(p, o), 403, p);
  await assert.rejects(fetch('http://127.0.0.1:45962/')); for (const s of [a, b]) { s.close(); s.closeAllConnections(); }
});
