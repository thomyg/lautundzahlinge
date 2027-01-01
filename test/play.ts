// Plays through the real game in Chrome: start, catch, drum, gate, every mini game, the parents' page. `node test/play.ts [shots folder] [only checks matching this]`
// Runs on a server and a data folder of its own, never on the family's.
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { chromium, type Page } from 'playwright-core';
import { start } from '../server/serve.ts';

const shots = process.argv[2] ?? join(tmpdir(), 'lautlinge-shots'); mkdirSync(shots, { recursive: true });
const data = mkdtempSync(join(tmpdir(), 'lautlinge-')), server = await start({ web: join(import.meta.dirname, '../dist'), data, port: 0 }), at = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const errors: string[] = [], failed: string[] = [];
async function open(width: number, height: number, sync = false) {
  const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, permissions: ['microphone'], deviceScaleFactor: 1 }), p = await c.newPage(); await c.addInitScript(() => sessionStorage.setItem('grown', '1'));
  if (!sync) await c.route(/\/api\/save/, x => x.fulfill({ json: {} })); // the checks run side by side and must not hand each other their progress
 
  p.on('pageerror', e => errors.push(e.message + ((e.stack ?? '').match(/\n.*/)?.[0] ?? ''))); p.on('console', m => m.type() === 'error' && errors.push(m.text())); p.on('response', r => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`)); return p;
}
const only = new RegExp(process.argv[3] ?? '');
// At most twelve at a time: with sixty pages open at once the slow ones ran into their time limits (2027-01-01).
let free = 12; const queue: (() => void)[] = [];
const check = async (name: string, f: () => Promise<unknown>) => { if (!only.test(name)) return; if (free) free--; else await new Promise<void>(ok => queue.push(ok)); const t = Date.now(); try { await f(); console.log('ok  ', name, Date.now() - t, 'ms'); } catch (e) { failed.push(name); console.log('FAIL', name, (e as Error).message.split('\n')[0]); } finally { const next = queue.shift(); if (next) next(); else free++; } };
const shot = (p: Page, n: string) => p.screenshot({ path: join(shots, n + '.png') });
const on = (p: Page, id: string) => p.waitForSelector(`#${id}.scene.on`, { timeout: 20_000 });
async function lab(p: Page, numbers = false) { await p.goto(at + '/#labor'); await on(p, 'lab'); if (numbers) await p.locator('#labnum').check(); }

// a red square as the "photo"
const jpg = async (p: Page) => Buffer.from((await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 900; c.height = 1200; const x = c.getContext('2d')!; x.fillStyle = '#c33'; x.fillRect(0, 0, 900, 1200); return c.toDataURL('image/jpeg').split(',')[1]!; })), 'base64');

await check('parents page: word with photo, recording, child', async () => {
  const p = await open(390, 844); await p.goto(at + '/eltern'); await p.waitForSelector('li'); await shot(p, 'eltern-woerter');
  const pickPhoto = async (label: string) => { const [f] = await Promise.all([p.waitForEvent('filechooser'), p.getByLabel(label, { exact: true }).click()]); await f.setFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: await jpg(p) }); };
  await p.locator('.add input').fill('Emma'); await pickPhoto('Foto für das neue Wort wählen'); await p.waitForSelector('.add .pic img'); await p.getByText('Wort hinzufügen').click(); await p.waitForSelector('li .word:text-is("Emma")');
  await pickPhoto('Foto für Mama wählen'); await p.waitForSelector('li:has(.word:text-is("Mama")) .pic img');
  const rec = p.getByLabel('Emma aufnehmen'); await rec.click(); await p.waitForTimeout(1500); await p.getByLabel('Emma aufnehmen').click(); await p.waitForSelector('text=Aufnahme löschen');
  await p.goto(at + '/eltern#kinder'); await p.reload(); await p.locator('main input').first().fill('Lena'); await p.locator('main input').first().blur(); await p.waitForSelector('text=Gespeichert'); await p.locator('input[type=date]').first().click({ position: { x: 20, y: 15 } }); await p.keyboard.type('09122018', { delay: 40 }); await p.locator('h2').first().click(); await p.waitForFunction(() => fetch('/api/config').then(r => r.json()).then(c => c.heroes[0].birthday === '2018-09-12')); await shot(p, 'eltern-kinder');
  await p.goto(at + '/eltern#stimme'); await p.waitForSelector('text=von'); await shot(p, 'eltern-stimme');
  for (const w of [390, 320]) { await p.setViewportSize({ width: w, height: 800 }); if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw new Error('too wide at ' + w); }
  const c = await (await fetch(at + '/api/config')).json() as any; if (c.heroes[0].name !== 'Lena' || !c.sounds.w_emma || c.words.length !== 2) throw new Error(JSON.stringify(c)); await p.context().close();
});
const start_ = async (w: number, h: number, tag: string, button = '#play') => {
  const p = await open(w, h); await p.goto(at + '/'); await p.waitForSelector('#heroes button'); await p.waitForLoadState('networkidle'); await shot(p, 'start-' + tag); await p.locator(button).click({ force: true }); await on(p, 'world'); await p.waitForTimeout(1500); await shot(p, 'welt-' + tag);
  const seen = await p.evaluate(() => Object.keys(localStorage)); await p.context().close(); return seen;
};
const games = ['grass', 'gate', 'slide', 'look', 'letter', 'ear', 'line', 'map', 'rest', 'abacus', 'twist', 'drum', 'balloon', 'chest', 'egg', 'sign', 'octo', 'ghost', 'memory', 'rhyme', 'race', 'raven', 'giant', 'king', 'dragon', 'grummel', 'house', 'party'];
const SCENE: Record<string, string> = { grass: 'fight', gate: 'spell', map: 'places', balloon: 'pop', chest: 'spell', egg: 'spell', sign: 'read', ghost: 'night', memory: 'memo', raven: 'duel', king: 'duel', dragon: 'duel', grummel: 'duel' };
await Promise.all([
  check('start and walk, phone upright', () => start_(390, 844, 'hoch')), check('start and walk, phone across', () => start_(844, 390, 'quer')), check('start and walk, tablet', () => start_(1180, 820, 'tablet')),
  ...games.filter(g => !['twist', 'look', 'line'].includes(g)).map((g, i) => (async () => { await new Promise(r => setTimeout(r, i * 250)); await check('game ' + g, async () => {
    const p = await open(...(i % 2 ? [844, 390] : [390, 844]) as [number, number]); await lab(p); await p.locator(`[data-g="${g}"]`).click(); await on(p, SCENE[g] ?? g); await p.waitForTimeout(6500); await shot(p, 'spiel-' + g); await p.context().close();
  }); })()),
]);
await Promise.all([
  check('numbers: start, upright', () => start_(390, 844, 'zahlen-hoch', '#play123')), check('numbers: start, across', () => start_(844, 390, 'zahlen-quer', '#play123')),
  ...games.filter(g => !['rhyme', 'slide', 'look', 'letter', 'ear', 'line', 'map', 'rest', 'abacus'].includes(g)).map((g, i) => (async () => { await new Promise(r => setTimeout(r, i * 250)); await check('numbers ' + g, async () => {
    const p = await open(...(i % 2 ? [844, 390] : [390, 844]) as [number, number]); await lab(p, true); await p.locator(`[data-g="${g}"]`).click(); await on(p, SCENE[g] ?? g); await p.waitForTimeout(6500); await shot(p, 'zahlen-' + g); await p.context().close();
  }); })()),
]);
// solves what stands there, as a child would: reads the sum or the row and taps the right Zahling
const solve = (text: string[]) => { const gap = text.join(' ').match(/(\d+) \+ \? = (\d+)/); if (gap) return +gap[2]! - +gap[1]!; const t = text.join(' ').replace('−', '-'), m = t.match(/(\d+) ([+-]) (\d+)/); if (m) return m[2] === '+' ? +m[1]! + +m[3]! : +m[1]! - +m[3]!;
  const v = text.map(x => (/^\d+$/.test(x) ? +x : null)), i = v.findIndex(x => x !== null), j = v.findIndex((x, k) => k > i && x !== null), d = (v[j]! - v[i]!) / (j - i); return v[i]! + (v.indexOf(null) - i) * d; };
const solver = (g: string, w: number, h: number) => check(`numbers solve ${g}`, async () => {
  const p = await open(w, h); await lab(p, true); await p.locator(`[data-g="${g}"]`).click(); await on(p, 'spell');
  await p.waitForSelector('.slot.now b', { timeout: 25_000 }); await p.waitForTimeout(500); await shot(p, 'loesen-' + g);
  const row = await p.locator('#slots .slot').evaluateAll(e => e.map(x => x.textContent!.trim())), wrong = p.locator(`#tray .tile:not([data-l="${solve(row)}"])`).first();
  await wrong.click({ force: true }); await p.waitForSelector('.slot.now', { timeout: 15_000 }); await p.waitForTimeout(6500); await shot(p, 'loesen-' + g + '-fehler');
  await p.locator(`#tray .tile[data-l="${solve(row)}"]`).click({ force: true }); await on(p, 'world'); await p.context().close();
});
await Promise.all([solver('gate', 390, 844), solver('chest', 844, 390), solver('egg', 390, 844),
  check('numbers fight: right answers beat Grummel', async () => {
    const p = await open(844, 390); await lab(p, true); await p.locator('[data-g="grummel"]').click(); await on(p, 'duel');
    for (let i = 0; i < 12 && !(await p.locator('#world.on').count()); i++) {
      if (!(await p.waitForSelector('#bub:not(.gone) .sum, #world.on', { timeout: 25_000 }).catch(() => null)) || (await p.locator('#world.on').count())) break;
      await p.waitForTimeout(300); const sum = await p.locator('#bub b').textContent(), t = p.locator(`#dtray .tile[data-l="${solve([sum!])}"]`); if (i === 0) await shot(p, 'loesen-kampf');
      const b = (await t.boundingBox())!; await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width / 2, b.y - 60); await p.mouse.up(); await p.waitForTimeout(1500); }
    await on(p, 'world'); await p.context().close();
  }),
  ...([['grass', 390, 844], ['grass', 844, 390], ['gate', 390, 844]] as const).map(([g, w, h]) => check(`numbers beginning ${g} ${w}`, async () => {
    const p = await open(w, h); await lab(p, true); await p.locator('[data-r="1"]').click(); await on(p, 'world'); await p.locator('#test').click(); await on(p, 'lab'); await p.locator(`[data-g="${g}"]`).click();
    if (g === 'grass') { await p.waitForFunction(() => document.querySelectorAll('#many text').length === 4, null, { timeout: 20_000 }); await shot(p, `anfang-gras-${w}`); await p.waitForSelector('.ball.hint', { timeout: 20_000 }); await p.waitForTimeout(300);
      const b = (await p.locator('.ball').boundingBox())!; await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width / 2, b.y - 60); await p.mouse.up(); await p.waitForSelector('#card.on', { timeout: 15_000 }); await shot(p, `anfang-gefangen-${w}`); }
    else for (const x of ['1', '2', '3', '4']) { await p.waitForFunction(k => [...document.querySelectorAll('#slots .slot')].findIndex(s => s.classList.contains('now')) === Number(k) - 1 && !document.querySelector('#tray.rest'), x, { timeout: 25_000 }); if (x === '3') await shot(p, 'anfang-tor'); await p.locator(`#tray .tile[data-l="${x}"]`).click({ force: true }); }
    await on(p, 'world'); await p.context().close();
  })),
  check('numbers switch: progress apart, coins together', async () => {
    const p = await open(390, 844); await p.goto(at + '/'); await p.evaluate(() => localStorage.setItem('lautlinge:kind1', JSON.stringify({ lvl: 3, 'n:m': 3, coins: 42 }))); await p.reload(); await p.locator('#play123').click({ force: true }); await on(p, 'world');
    if (!(await p.locator('#coins').textContent())!.includes('42')) throw new Error('coins not shared'); await p.waitForTimeout(800); await p.locator('#modeb').click(); await on(p, 'title'); await p.waitForTimeout(500); await p.locator('#play').click({ force: true }); await on(p, 'world'); const s = await p.evaluate(() => JSON.parse(localStorage.getItem('lautlinge:kind1')!)); if (s.lvl !== 3 || s.coins !== 42) throw new Error(JSON.stringify(s)); await p.context().close();
  })]);
await Promise.all([
  check('sync: progress reaches another device, a reset too', async () => {
    const a = await open(390, 844, true), b = await open(844, 390, true), key = 'lautlinge:gast'; await a.goto(at + '/'); await a.locator('#heroes [data-h="gast"]').click();
    await a.evaluate(k => localStorage.setItem(k, JSON.stringify({ lvl: 2, 'n:m': 3, coins: 7 })), key); await a.reload(); await a.waitForTimeout(2500);
    await b.goto(at + '/'); await b.waitForTimeout(700); await b.locator('#heroes [data-h="gast"]').click(); const there = await b.evaluate(k => JSON.parse(localStorage.getItem(k)!), key); if (there.lvl !== 2) throw new Error('not synced ' + JSON.stringify(there));
    await b.locator('#guestbox .go').click(); await b.locator('#play').click({ force: true }); await on(b, 'world'); if (!(await b.locator('#coins').textContent())!.includes('7')) throw new Error('coins'); await b.context().close();
    const e = await open(390, 844, true); e.on('dialog', d => void d.accept()); await e.goto(at + '/eltern#kinder'); await e.waitForSelector('text=Gebiet 3'); await shot(e, 'eltern-kinder3'); await e.locator('li:has-text("Gast") summary:has-text("Spielstand")').click(); await e.locator('li:has-text("Gast") >> text=Spielstand zurücksetzen').click(); await e.waitForSelector('text=Gast beginnt von vorne');
    await a.reload(); await a.waitForTimeout(700); if ((await a.evaluate(k => localStorage.getItem(k), key)) !== '{}') throw new Error('reset did not arrive'); await e.locator('li:has-text("Gast") >> text=Letzten Stand zurückholen').click(); await e.waitForSelector('li:has-text("Gast") >> text=Gebiet 3'); for (const p of [a, e]) await p.context().close();
  }),
  ...([[390, 844], [844, 390]] as const).map(([w, h]) => check(`numbers twist solved ${w}`, async () => {
    const p = await open(w, h); const heard: string[] = []; await lab(p, true); await p.locator('[data-g="twist"]').click(); await on(p, 'twist'); void heard;
    // the test cannot hear: it tries the digits until the place takes one
    for (let k = 0; k < 4; k++) for (const place of ['ones', 'tens']) {
      await p.waitForFunction(([k, place]) => document.querySelectorAll('#twist .stars .on').length === Number(k) && document.querySelector(`#twist .${place}.now`), [k, place] as const, { timeout: 25_000 });
      for (let i = 0; i < 4 && (await p.locator(`#twist .${place}.now`).count()); i++) { const b = p.locator('#twist .tray button').nth(i); if (await b.isDisabled()) continue; await b.dispatchEvent('click'); /* the TEST badge covers some */ await p.waitForTimeout(300); await p.waitForFunction(() => !document.querySelector('#twist .tray .no')); await p.waitForTimeout(200); if (k === 0 && i === 0) await shot(p, `drehzahl-${w}-${place}`); }
    }
    await on(p, 'world'); await p.context().close();
  })),
  ...([[9, 'gate'], [11, 'chest'], [12, 'grass'], [13, 'gate'], [15, 'octo'], [15, 'memory'], [12, 'sign'], [15, 'grummel'], [14, 'ghost'], [15, 'giant'], [12, 'balloon']] as const).map(([k, g], i) => check(`numbers big ${k} ${g}`, async () => {
    const p = await open(...(i % 2 ? [844, 390] : [390, 844]) as [number, number]); await lab(p, true); await p.locator(`[data-r="${k}"]`).click(); await on(p, 'world'); await p.locator('#test').click(); await on(p, 'lab'); await p.locator(`[data-g="${g}"]`).click(); await on(p, SCENE[g] ?? g); await p.waitForTimeout(7000); await shot(p, `gross-${k}-${g}`); await p.context().close();
  })),
]);
// the counting frame, solved as a child would: push the bead, then tap the number that lies on the left
const sizes = [[390, 844], [844, 390], [1180, 820], [320, 568], [1024, 600], [1280, 800]] as const;
await Promise.all([...sizes.map(([w, h]) => check(`abacus first stage ${w}`, async () => {
  const p = await open(w, h); await p.goto(at + '/'); await p.waitForSelector('#heroes button'); await shot(p, `start3-${w}`); await p.locator('#playab').click({ force: true }); await on(p, 'abacus');
  if (await p.evaluate(() => [...document.querySelectorAll('#back, #abacus .big, #abacus .answers button')].some(b => { const q = b.getBoundingClientRect(); return q.width && (q.left < 0 || q.right > innerWidth || q.bottom > innerHeight); }))) throw new Error('a button is cut off');
  await p.waitForSelector('#abacus .hand'); await p.waitForTimeout(900); await shot(p, `rahmen-hand-${w}`);
  for (let k = 0; k < 5; k++) {
    await p.waitForFunction(n => (document.querySelector('#abacus .frame') as HTMLElement).dataset.round === String(n) && !document.querySelector('#abacus .hand'), k, { timeout: 25_000 }); const text = (await p.locator('#abacus .task').textContent())!.trim();
    if (text === '?') { await p.waitForSelector('#abacus .answers button', { timeout: 15_000 }); await shot(p, `rahmen-frage-${w}`); await p.locator(`#abacus .answers [data-n="${await p.locator('#abacus .bead.in').count()}"]`).click(); }
    else { await p.locator('#abacus .bead').nth(Number(text) - 1).click(); await p.waitForTimeout(300); if (await p.locator('#abacus .bead.in').count() !== Number(text)) throw new Error('beads'); }
  }
  await on(p, 'rest'); await shot(p, `pause-${w}`); const s = await p.evaluate(() => [localStorage.getItem('lautlinge:kind1:zahlen'), localStorage.getItem('lautlinge:kind1')].map(x => JSON.parse(x!)));
  if (s[0]['ab:stage'] !== 1 || s[1].coins !== 5) throw new Error(JSON.stringify(s)); await p.locator('#rest .go').click(); await on(p, 'abacus'); await p.waitForSelector('#abacus .stages [data-i="1"].on'); await p.locator('#back').click(); await on(p, 'title'); await p.waitForTimeout(500); await p.locator('#play123').click({ force: true }); await on(p, 'world'); await p.context().close();
})),
...([[4, 390, 844], [5, 844, 390], [6, 390, 844], [7, 390, 844], [8, 844, 390], [10, 844, 390], [11, 390, 844], [12, 844, 390], [4, 1180, 820], [13, 1180, 820], [13, 320, 568]] as const).map(([stage, w, h]) => check(`abacus stage ${stage} ${w}`, async () => {
  const p = await open(w, h); await p.goto(at + '/'); await p.evaluate(n => localStorage.setItem('lautlinge:kind1:zahlen', JSON.stringify({ 'ab:stage': n - 1 })), stage); await p.reload(); await p.locator('#playab').click({ force: true }); await on(p, 'abacus');
  await p.waitForFunction(() => document.querySelector('#abacus .task')!.children.length); const parts = (await p.locator('#abacus .task span').allTextContents()), move = async (n: number, last: number) => { // full rods first
    for (let r = 0; r * 10 < Math.max(n, last); r++) { const want = Math.max(0, Math.min(10, n - r * 10)), has = await p.locator('#abacus .rod').nth(r).locator('.in').count(); if (want > has) await p.locator('#abacus .rod').nth(r).locator('.bead').nth(want - 1).click(); else if (want < has) await p.locator('#abacus .rod').nth(r).locator('.bead').nth(want).click(); } };
  const a = Number(parts[0]); await move(a, 0); await p.waitForTimeout(500); await shot(p, `rahmen-stufe-${stage}-${w}`); const signs = await p.locator('#abacus .task .op').evaluateAll(e => e.map(x => x.getBoundingClientRect().width)); if (signs.some(x => x < 12)) throw new Error('a sign is squeezed: ' + signs);
  if (parts.length > 1) { const fill = parts[2] === '?', b = fill ? Number(parts[4]) - a : Number(parts[2]), sum = parts[1] === '+' ? a + b : a - b, r = fill ? b : sum; await p.waitForFunction(() => document.querySelectorAll('#abacus .task span')[2]!.classList.contains('now'), null, { timeout: 15_000 });
    const over = parts[1] === '+' ? (a % 10) + (b % 10) > 10 : a % 10 < b % 10 && a !== 10, ten = parts[1] === '+' ? Math.ceil(a / 10) * 10 : Math.floor(a / 10) * 10; if (over) { await move(ten, a); await shot(p, `rahmen-ueber-${stage}`); await p.waitForTimeout(3200); await move(sum, ten); } else await move(sum, a); await p.waitForSelector('#abacus .answers button', { timeout: 15_000 }); await shot(p, `rahmen-stufe-${stage}-${w}-frage`); await p.locator(`#abacus .answers button:not([data-n="${r}"])`).first().click(); await p.waitForSelector('#abacus .answers .dim'); await p.waitForSelector('#abacus .bead.show', { timeout: 10_000 }); await p.locator(`#abacus .answers [data-n="${r}"]`).click(); // in the middle of the counting
 }
  await p.waitForSelector('#abacus .stars .on', { timeout: 20_000 }); await p.locator('#abacus .stages [data-i="-1"]').click(); await p.waitForTimeout(400); await p.locator('#abacus .rod').nth(2).locator('.bead').nth(6).click(); await p.waitForTimeout(400); if ((await p.locator('#abacus .task').textContent()) !== '7') throw new Error('free play'); await shot(p, `rahmen-frei-${stage}`); await p.context().close();
}))]);
await check('gate opens in late places also with numbers up to 10 and 20', async () => {
  for (const [max, lvl] of [[10, 10], [20, 12], [5, 14]] as const) { const p = await open(390, 844); await p.route('**/api/config', async x => { const r = await x.fetch(), c = await r.json(); c.heroes[0].numbers = { max, minus: true, abacus: 100 }; await x.fulfill({ json: c }); });
    const s: Record<string, number> = { lvl, charge: 5, king: 1, dragon: 1, wins: 3, rest: 9, 'did:land3': 1, ['tried:' + lvl]: max === 20 ? 14 : 0 }; for (let i = 0; i <= 10; i++) { s['n:' + i] = 4; s['g:' + i] = 5; }
    await p.goto(at + '/'); await p.evaluate(s => localStorage.setItem('lautlinge:kind1:zahlen', JSON.stringify(s)), s); await p.reload(); await p.locator('#play123').click({ force: true }); await on(p, 'world'); await p.waitForTimeout(400); const gems = await p.locator('#gems .gem.on').count(); if (gems !== 5) throw new Error(`up to ${max}: ${gems} gems`); await p.context().close(); }
});
await check('frame: a whole stage of sums, thinking first at the end, once wrong', async () => {
  const p = await open(390, 844); await p.goto(at + '/'); await p.evaluate(() => localStorage.setItem('lautlinge:kind1:zahlen', JSON.stringify({ 'ab:stage': 2 }))); await p.reload(); await p.locator('#playab').click({ force: true }); await on(p, 'abacus');
  const state = () => p.evaluate(() => ({ rest: !!document.querySelector('#rest.on'), round: (document.querySelector('#abacus .frame') as HTMLElement).dataset.round, parts: [...document.querySelectorAll('#abacus .task span')].map(x => x.textContent!), now: [...document.querySelectorAll('#abacus .task span')].findIndex(x => x.classList.contains('now')), beads: document.querySelectorAll('#abacus .bead.in').length, answers: document.querySelectorAll('#abacus .answers button:not(.yes)').length }));
  await p.evaluate(() => { new MutationObserver(m => m.forEach(x => x.addedNodes.forEach(n => (n as HTMLElement).className === 'bite' && ((window as any).bites = ((window as any).bites ?? 0) + 1)))).observe(document.body, { childList: true }); }); let erred = false, thinking = 0; const end = Date.now() + 95_000;
  for (;;) { const s = await state(); if (s.rest) break; if (Date.now() > end) throw new Error('stuck at ' + JSON.stringify(s)); const a = Number(s.parts[0]), b = Number(s.parts[2]), sum = a + b;
    if (s.answers) { if (!s.beads) thinking++; const wrong = !s.beads && !erred; if (wrong) erred = true; await p.locator(wrong ? `#abacus .answers button:not([data-n="${sum}"])` : `#abacus .answers [data-n="${sum}"]`).first().click({ timeout: 2000 }).catch(() => 0); await p.waitForTimeout(1200); if (wrong) await shot(p, 'rahmen-selbst'); }
    else if (s.now === 0 && s.beads < a) await p.locator('#abacus .bead').nth(a - 1).click(); else if (s.now === 2 && s.beads < sum) await p.locator('#abacus .bead').nth(sum - 1).click(); await p.waitForTimeout(250); }
  const bites = await p.evaluate(() => (window as any).bites); if (!bites) throw new Error('nobody ate'); if (thinking < 2) throw new Error('did not ask to think first'); const left = await p.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('lautlinge:kind1:zahlen')!)).filter(([k, v]) => k.startsWith('offen:3_') && v)); if (left.length !== 1) throw new Error('the open sum was not kept: ' + JSON.stringify(left)); await p.context().close();
});
await check('drum: shows the rule, then four words by syllable win', async () => {
  const p = await open(390, 844); await lab(p); await p.locator('[data-g="drum"]').click(); await on(p, 'drum');
  await p.waitForSelector('.drumhand'); await p.waitForFunction(() => document.querySelectorAll('#stones .on').length >= 2, null, { timeout: 20_000 }); await shot(p, 'trommel-vorfuehrung'); await p.waitForSelector('.drumhand', { state: 'detached', timeout: 20_000 });
  const { BUILTIN } = await import('../src/words.ts');
  for (let round = 0; round < 4; round++) {
    await p.waitForFunction(r => document.querySelectorAll('#beats .on').length === r, round, { timeout: 20_000 }); await p.waitForTimeout(3600);
    const pic = await p.locator('#dpic').innerHTML(), w = BUILTIN.find(b => b.pic === pic); const beats = w?.beats ?? 2;
    for (let i = 0; i < beats; i++) { await p.locator('#drumb').dispatchEvent('pointerdown'); await p.waitForTimeout(250); }
  }
  await on(p, 'world'); await p.context().close();
});
await Promise.all([
  ...([[390, 844], [844, 390]] as const).map(([w, h]) => check(`slide solved ${w}`, async () => {
    const p = await open(w, h); await lab(p); await p.locator('[data-g="slide"]').click(); await on(p, 'slide');
    for (let k = 0; k < 4; k++) { await p.waitForFunction(k => document.querySelectorAll('#slide .stars .on').length === k && document.querySelector('#slide .cards button:not(.yes)'), k, { timeout: 30_000 }); await p.waitForTimeout(700); if (k % 2 === 0) await shot(p, `rutsche-${w}-${k}`);
      const want = (await p.locator('#slide .track b').allTextContents()).join('').toLowerCase(), b = p.locator(`#slide .cards [data-s="${want}"]`); await b.dispatchEvent('click'); if (k < 2) { await p.waitForTimeout(500); if (k === 0) await shot(p, `rutsche-gewaehlt-${w}`); await b.dispatchEvent('click'); } }
    await on(p, 'world'); await p.context().close();
  })),
  ...([[390, 844], [844, 390]] as const).map(([w, h]) => check(`look solved ${w}`, async () => {
    const p = await open(w, h); await lab(p, true); await p.locator('[data-g="look"]').click(); await on(p, 'look');
    for (let k = 0; k < 5; k++) { await p.waitForFunction(k => document.querySelectorAll('#look .stars .on').length === k && document.querySelector(k % 2 ? '#look .answers button' : '#look .field button'), k, { timeout: 25_000 }); if (k < 2) await shot(p, `schau-${w}-${k}`);
      if (k % 2 === 0) { const n = await p.locator('#look .field button').evaluateAll(e => e.map(x => Number((x as HTMLElement).dataset.n))), want = k === 4 ? Math.min(...n) : Math.max(...n); await p.locator(`#look .field [data-n="${want}"]`).click(); }
      else for (let i = 0; i < 3 && (await p.locator('#look .answers .yes').count()) === 0; i++) { await p.locator('#look .answers button').nth(i).dispatchEvent('click'); await p.waitForTimeout(900); } }
    await on(p, 'world'); await p.context().close();
  })),
  ...([[390, 844], [844, 390]] as const).map(([w, h]) => check(`letter solved ${w}`, async () => {
    const p = await open(w, h); await lab(p); await p.locator('[data-g="letter"]').click(); await on(p, 'letter'); await p.waitForTimeout(600); await shot(p, `post-${w}`);
    for (let k = 0; k < 6; k++) { const line = p.locator('#letter .paper .now'); await line.waitFor({ timeout: 15_000 }); const w = (await line.textContent())!.replace(/[^a-zäöüß]/gi, '').toLowerCase(); await p.locator(`#letter .pictures [data-w="${w}"]`).click(); if (k === 1) await shot(p, `post-${w.length}-halb`); await p.waitForTimeout(900); if (k === 2) await p.waitForTimeout(1200); }
    await on(p, 'world'); await p.context().close();
  })),
  ...([[390, 844], [844, 390]] as const).flatMap(([w, h]) => [check(`ear solved ${w}`, async () => {
    const p = await open(w, h); await lab(p); await p.locator('[data-g="ear"]').click(); await on(p, 'ear'); await p.waitForTimeout(500);
    for (let k = 0; k < 4; k++) { await p.waitForFunction(k => document.querySelectorAll('#ear .stars .on').length === k && !document.querySelector('#ear .yes'), k, { timeout: 25_000 }); if (k % 2 === 0) await shot(p, `ohren-${w}-${k}`); for (let i = 0; i < 3 && !(await p.locator('#ear .yes').count()); i++) { await p.locator('#ear .row button').nth(i).dispatchEvent('click'); await p.waitForTimeout(850); } }
    await on(p, 'world'); await p.context().close();
  }), check(`line solved ${w}`, async () => {
    const p = await open(w, h); await lab(p, true); await p.locator('[data-g="line"]').click(); await on(p, 'line_'); await p.waitForTimeout(500); const tap = async (n: number) => { const b = (await p.locator('#line_ .track_').boundingBox())!; await p.mouse.click(b.x + b.width * (0.04 + (n / 100) * 0.92), b.y - 8); };
    for (let k = 0; k < 4; k++) { await p.waitForFunction(k => document.querySelectorAll('#line_ .stars .on').length === k && !document.querySelector('#line_ .goal'), k, { timeout: 25_000 }); const n = Number(await p.locator('#line_ .sought').textContent()); if (k === 0) { await tap(n > 50 ? n - 25 : n + 25); await p.waitForTimeout(700); await shot(p, `strahl-${w}`); } await tap(n); }
    await on(p, 'world'); await p.context().close();
  })]),
  check('guest: carry on or start afresh', async () => {
    const p = await open(390, 844); await p.goto(at + '/'); await p.evaluate(() => localStorage.setItem('lautlinge:gast', JSON.stringify({ lvl: 2, 'n:m': 3 }))); await p.reload(); await p.locator('#heroes [data-h="gast"]').click(); await p.waitForSelector('#guestbox.on'); await shot(p, 'gast'); await p.locator('#guestbox [data-f="girl"]').click(); await p.locator('#guestbox .go').click(); if ((await p.evaluate(() => localStorage.getItem('lautlinge:gast')))!.length < 5) throw new Error('lost');
    await p.locator('#heroes [data-h="gast"]').click(); await p.locator('#guestbox .fresh').click(); if ((await p.evaluate(() => localStorage.getItem('lautlinge:gast'))) === '{}') throw new Error('one tap was enough'); await p.locator('#guestbox .fresh').click({ force: true }); if ((await p.evaluate(() => localStorage.getItem('lautlinge:gast'))) === '{}') throw new Error('a double tap was enough'); await p.waitForTimeout(1500); await p.locator('#guestbox .fresh').click({ force: true }); if ((await p.evaluate(() => localStorage.getItem('lautlinge:gast'))) !== '{}') throw new Error('not fresh'); await p.context().close();
  }),
  check('the arrow leads out of every game', async () => {
    const p = await open(390, 844); await lab(p);
    for (const g of ['balloon', 'octo', 'ghost', 'drum', 'memory', 'race', 'gate', 'grass', 'grummel', 'giant', 'house', 'map']) { await p.locator(`[data-g="${g}"]`).click(); await on(p, SCENE[g] ?? g); await p.waitForTimeout(200); await p.locator('#back').click(); await on(p, 'world'); await p.locator('#test').click(); await on(p, 'lab'); }
    await p.context().close();
  }),
  check('the grown-ups\' question holds, also after a wrong answer', async () => {
    const p = await open(390, 844); await p.goto(at + '/'); await p.locator('#play').click({ force: true }); await on(p, 'world'); await p.waitForTimeout(500); const b = (await p.locator('#gear').boundingBox())!, hold = async () => { await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.waitForTimeout(1400); await p.mouse.up(); await p.waitForSelector('#adult.on'); };
    const sum = async () => { const m = (await p.locator('#adult p').textContent())!.match(/(\d+) × (\d+)/)!; return +m[1]! * +m[2]!; };
    await hold(); await shot(p, 'frage'); await sum(); await p.locator('#adult input').fill('1'); await p.locator('#adult .ok').click(); if (await p.locator('#par.on').count()) throw new Error('wrong answer let through');
    await hold(); await p.locator('#adult input').fill(String(await sum())); await p.locator('#adult .ok').click(); await on(p, 'par'); await p.context().close();
  }),
  ...([[390, 844], [844, 390], [1024, 600]] as const).map(([w, h]) => check(`hunt at home ${w}`, async () => {
    const p = await open(w, h); await lab(p); const img = { name: 'a.jpg', mimeType: 'image/jpeg', buffer: await jpg(p) }; await p.locator('[data-r="4"]').click(); await on(p, 'world'); await p.locator('#huntb').click(); await on(p, 'hunt');
    await p.waitForSelector('#hunt .seeking'); await p.waitForTimeout(500); await shot(p, `suche-${w}`); await p.locator('#hunt input').setInputFiles({ name: 'x.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('no picture') }); await p.waitForTimeout(300); if (!(await p.locator('#hunt .seeking').count())) throw new Error('took a broken file');
    await p.locator('#hunt input').setInputFiles(img); await p.waitForSelector('#hunt .print img'); await p.waitForTimeout(300); await shot(p, `suche-${w}-fund`);
    await p.waitForFunction(() => document.querySelector('#hunt .seeking') && document.querySelectorAll('#hunt .stars .on').length === 1, null, { timeout: 15_000 }); const sign = await p.locator('#hunt .sign').innerHTML();
    await p.locator('#back').click(); await on(p, 'world'); await p.locator('#huntb').click(); await p.waitForSelector('#hunt .seeking'); if ((await p.locator('#hunt .sign').innerHTML()) !== sign) throw new Error('the hunt under way was forgotten'); // as after the camera pushed the game out of memory
    if (await p.locator('#hunt .like').count()) { await p.locator('#hunt .like').click(); await p.waitForTimeout(200); await shot(p, `suche-${w}-hilfe`); }
    for (let k = 1; k < 3; k++) { await p.waitForFunction(k => document.querySelector('#hunt .seeking') && document.querySelectorAll('#hunt .stars .on').length === k, k, { timeout: 15_000 }); if (k === 2) await shot(p, `suche-${w}-3`); await p.locator('#hunt .found').click(); }
    await p.waitForSelector('#hunt .end', { timeout: 15_000 }); await shot(p, `suche-${w}-ende`); await on(p, 'world'); await p.locator('#huntb').click(); await p.waitForSelector('#hunt .menu'); await shot(p, `suche-${w}-wahl`); await p.locator('#hunt .mine').click(); await p.locator('#hunt .chest button').first().waitFor();
    if ((await p.locator('#hunt .chest button').count()) !== 1) throw new Error('chest'); await shot(p, `suche-${w}-kiste`); await p.locator('#hunt .chest button').click(); await shot(p, `suche-${w}-gross`); await p.locator('#hunt .bin').click(); await p.waitForSelector('#adult.on');
    const m = (await p.locator('#adult p').textContent())!.match(/(\d+) × (\d+)/)!; await p.locator('#adult input').fill(String(+m[1]! * +m[2]!)); await p.locator('#adult .ok').click(); await p.waitForSelector('#hunt .chest:empty', { state: 'attached' }); await p.locator('#back').click(); await p.waitForSelector('#hunt .seeking'); await p.context().close();
  })),
  check('hunt: what to count is there to see', async () => {
    const p = await open(390, 844); await lab(p, true); await p.locator('[data-g="hunt"]').click(); await on(p, 'hunt'); await p.locator('#hunt .found').click(); await p.waitForSelector('#hunt .sign.count', { timeout: 15_000 }); await p.waitForTimeout(200); await shot(p, 'suche-zahl');
    const b = (await p.locator('#hunt .sign.count svg').first().boundingBox())!; if (b.width < 60 || b.height < 30) throw new Error(JSON.stringify(b)); await p.locator('#back').click(); await p.context().close();
  }),
  ...([[390, 844], [844, 390], [1024, 600]] as const).map(([w, h]) => check(`two together ${w}`, async () => {
    const p = await open(w, h); await p.goto(at + '/'); await p.evaluate(() => { localStorage.setItem('lautlinge:kind1', JSON.stringify({ lvl: 5, coins: 7, ...Object.fromEntries([...'masolinefbhru'].map(l => ['n:' + l, 3])) })); localStorage.setItem('lautlinge:kind2', JSON.stringify({ coins: 1 })); }); await p.reload(); await p.waitForSelector('#heroes button'); await p.waitForTimeout(300); await shot(p, `zwei-${w}-start`);
    await p.locator('#playduo').click({ force: true }); await on(p, 'duo'); await p.waitForTimeout(400); await shot(p, `zwei-${w}-wer`); await p.locator('#duo .go2').click();
    for (let k = 0; k < 4; k++) { await p.waitForFunction(k => document.querySelector('#duo .play:not(.hands)') && document.querySelectorAll('#duo .stars .on').length === k, k, { timeout: 20_000 }); await p.waitForTimeout(250); if (k < 2) await shot(p, `zwei-${w}-${k}`);
      const right = k % 2 ? String(await p.evaluate(() => document.querySelectorAll('#duo .heap svg text, #duo .heap svg image, #duo .heap svg use').length)) : (await p.locator('#duo .paper2').textContent())!.toLowerCase(); if (k === 0) { await p.locator(`#duo [data-x]:not([data-x="${right}"])`).first().click(); await p.waitForTimeout(700); }
      await p.locator(`#duo [data-x="${right}"]`).click(); await p.waitForSelector('#duo .hands', { timeout: 10_000 }); if (k === 0) { await p.waitForTimeout(200); await shot(p, `zwei-${w}-hand`); await p.locator('#duo .palm').first().click({ force: true }); await p.waitForTimeout(1900); if (!(await p.locator('#duo .hands').count()) || (await p.locator('#duo .way2.free').count())) throw new Error('one hand was enough'); }
      await p.locator('#duo .palm').first().click({ force: true }); await p.locator('#duo .palm').nth(1).click({ force: true }); }
    await p.waitForSelector('#duo .over', { timeout: 15_000 }); await p.waitForTimeout(300); await shot(p, `zwei-${w}-ende`); await p.locator('#duo .go2').click({ force: true }); await on(p, 'title');
    const c = await p.evaluate(() => ['kind1', 'kind2'].map(k => JSON.parse(localStorage.getItem('lautlinge:' + k)!))); if (c[0].coins !== 17 || c[1].coins !== 11 || c[0]['n:m'] !== 3) throw new Error(JSON.stringify(c)); await p.context().close();
  })),
  check('two fingers open it, one finger going back and forth does not', async () => {
    const p = await open(1024, 600); await p.goto(at + '/'); await p.locator('#playduo').click({ force: true }); await on(p, 'duo'); await p.locator('#duo .go2').click(); await p.waitForSelector('#duo .four'); const cdp = await p.context().newCDPSession(p);
    for (const b of await p.locator('#duo .four button').all()) { if (await p.locator('#duo .hands').count()) break; await b.click({ force: true }); await p.waitForTimeout(800); } await p.waitForSelector('#duo .hands', { timeout: 15_000 }); await p.waitForTimeout(1800); // the last click may already have met a hand
    const [a, b] = await p.locator('#duo .palm').evaluateAll(e => e.map(x => { const r = x.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })), touch = (type: string, touchPoints: object[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints } as never);
    for (const q of [a, b, a, b]) { await touch('touchStart', [{ ...q, id: 1 }]); await p.waitForTimeout(80); await touch('touchEnd', []); await p.waitForTimeout(450); } if (await p.locator('#duo .way2.free').count()) throw new Error('one finger was enough');
    await touch('touchStart', [{ ...a, id: 1 }]); await p.waitForTimeout(700); await touch('touchStart', [{ ...a, id: 1 }, { ...b, id: 2 }]); await p.waitForSelector('#duo .way2.free', { timeout: 2000 }); await touch('touchEnd', []); await p.context().close();
  }),
  check('a visit broken off leaves no dirt behind, a double tap on the arrow starts nothing', async () => {
    const p = await open(390, 844); await p.goto(at + '/'); await p.locator('#playpup').click({ force: true }); await on(p, 'pup'); await p.evaluate(() => { const d = document.createElement('button'); d.className = 'dirt'; document.querySelector('#pup .dog')!.append(d); });
    const b = (await p.locator('#back').boundingBox())!; await p.mouse.dblclick(b.x + 20, b.y + 20, { delay: 40 }); await p.waitForTimeout(900); await on(p, 'title'); await p.locator('#playpup').click({ force: true }); await on(p, 'pup'); if (await p.locator('#pup .dirt').count()) throw new Error('dirt'); await p.context().close();
  }),
  check('what was played elsewhere meanwhile is not overwritten', async () => {
    const p = await open(390, 844); await p.goto(at + '/'); await p.evaluate(() => { localStorage.setItem('lautlinge:kind1', JSON.stringify({ lvl: 1, coins: 5, 'n:m': 3 })); localStorage.setItem('lautlinge:kind1#t', '1000'); }); await p.reload(); await p.waitForSelector('#heroes button'); await p.waitForTimeout(600);
    await p.route(/\/api\/saves/, x => x.fulfill({ json: { 'kind1/abc': { t: Date.now(), s: { lvl: 3, coins: 90, 'n:m': 3 } } } })); await p.locator('#play').click({ force: true }); await on(p, 'world'); const s = await p.evaluate(() => JSON.parse(localStorage.getItem('lautlinge:kind1')!)); if (s.lvl !== 3 || s.coins !== 90) throw new Error(JSON.stringify(s)); await p.context().close();
  }),
  ...([[390, 844], [844, 390], [1024, 600]] as const).map(([w, h]) => check(`puppy ${w}`, async () => {
    const p = await open(w, h); await p.goto(at + '/'); await p.waitForSelector('#heroes button'); await p.locator('#playpup').click({ force: true }); await on(p, 'pup'); const seen = new Set<string>();
    for (let t = 0; t < 200 && !(await p.locator('#pup .end2').isVisible()); t++) {
      const now = await p.evaluate(() => document.querySelector('#pup .things [data-f]') ? 'food' : document.querySelector('#pup .things [data-c]') ? 'ball' : document.querySelector('#pup .things .busch') ? 'hide' : document.querySelector('#pup .dirt') ? 'wash' : document.querySelector('#pup .night2') ? 'night' : ''); if (now && !seen.has(now)) { seen.add(now); await p.waitForTimeout(350); await shot(p, `hund-${w}-${now}`); }
      if (now === 'food') { const f = await p.evaluate(() => document.querySelector('#pup .bubble')!.textContent!.trim()); if (f) { const b = p.locator(`#pup .things [data-f="${[...f][0]}"]`); if (await b.count()) await b.click({ timeout: 800 }).catch(() => {}); } await p.waitForTimeout(420); }
      else if (now === 'ball') { for (const b of await p.locator('#pup .things button').all()) await b.click({ timeout: 700, force: true }).catch(() => {}); await p.waitForTimeout(500); }
      else if (now === 'hide') { for (const b of await p.locator('#pup .things button').all()) await b.click({ timeout: 700, force: true }).catch(() => {}); await p.waitForTimeout(500); }
      else if (now === 'wash') { const d = p.locator('#pup .dirt').first(); await d.click({ timeout: 700, force: true }).catch(() => {}); }
      else if (now === 'night') { await p.locator('#pup .dog').click({ timeout: 700, force: true }).catch(() => {}); await p.waitForTimeout(300); } else await p.waitForTimeout(300);
    }
    if (seen.size !== 5) throw new Error([...seen].join()); await shot(p, `hund-${w}-ende`); await p.locator('#pup .end2').click({ force: true }); await on(p, 'title'); if ((await p.evaluate(() => JSON.parse(localStorage.getItem('lautlinge:kind1')!)['gift:pup'])) !== 1) throw new Error('visit not kept'); await p.context().close();
  })),
  ...([[390, 844], [844, 390], [1024, 600]] as const).map(([w, h]) => check(`birthday ${w}`, async () => {
    const p = await open(w, h), now = new Date(), day = `${now.getFullYear() - 4}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    await p.route(/\/api\/config/, async x => { const r = await x.fetch(), c = await r.json() as any; c.heroes[0].birthday = day; await x.fulfill({ json: c }); }); await p.goto(at + '/'); await p.waitForSelector('#heroes button'); await p.locator('#play').click({ force: true }); await on(p, 'cake'); const c = p.locator('#cake .candles button');
    if ((await c.count()) !== 4) throw new Error('candles'); for (let i = 0; i < 4; i++) { await c.nth(i).click(); await p.waitForTimeout(350); if (i === 2) await shot(p, `torte-${w}`); }
    await p.waitForSelector('#cake .lit.hint', { timeout: 1500 }); await p.waitForTimeout(250); await shot(p, `torte-${w}-an`); for (let i = 0; i < 4; i++) await c.nth(i).click(); await p.waitForTimeout(900); await shot(p, `torte-${w}-aus`);
    await p.locator('#cake .next').waitFor({ timeout: 15_000 }); await p.locator('#cake .next').click({ force: true }); await on(p, 'world'); await p.locator('#modeb').click(); await on(p, 'title'); await p.waitForTimeout(500); await p.locator('#play123').click({ force: true }); await on(p, 'world'); await p.context().close(); // once is enough, also in the number game
  })),
  check('good night leads to the start screen', async () => { const p = await open(844, 390); await lab(p); await p.locator('[data-g="rest"]').click(); await on(p, 'rest'); await p.locator('#rest .sleep').click(); await p.waitForTimeout(700); await shot(p, 'gute-nacht'); await on(p, 'title'); await p.context().close(); }),
  check('the map takes the child to a place it knows', async () => { const p = await open(390, 844); await lab(p); await p.locator('[data-r="4"]').click(); await on(p, 'world'); await p.locator('#mapb').click(); await on(p, 'places'); await p.waitForTimeout(400); await shot(p, 'karte'); await p.locator('#places [data-k="1"]').click(); await on(p, 'world'); await p.waitForTimeout(600); await shot(p, 'karte-wald'); await p.locator('#houseb').click(); await on(p, 'house'); await p.waitForTimeout(500); await shot(p, 'haus'); await p.context().close(); }),
]);
await check('each child has a save of its own', async () => {
  const p = await open(390, 844), coins = async (n: number) => { await p.locator('#heroes button').nth(n).click(); if (n === 2) await p.locator('#guestbox .go').click(); await p.locator('#play').click({ force: true }); await on(p, 'world'); const c = (await p.locator('#coins').textContent())!.trim(); await p.locator('#modeb').click(); await on(p, 'title'); return c; };
  await p.goto(at + '/'); await p.evaluate(() => localStorage.setItem('lautlinge:kind1', JSON.stringify({ lvl: 3, 'n:m': 3, coins: 42 }))); await p.reload();
  const c = [await coins(0), await coins(1), await coins(2)]; if (c.join() !== '42,0,0') throw new Error(c.join()); await p.context().close();
});
await check('plays without a network', async () => {
  const p = await open(390, 844); await p.goto(at + '/'); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1500); await p.reload(); await p.waitForLoadState('networkidle'); await p.context().setOffline(true); await p.reload(); await p.locator('#play').click({ force: true }); await on(p, 'world'); await p.context().close();
});
await browser.close(); server.close(); server.closeAllConnections(); rmSync(data, { recursive: true });
console.log('shots in', shots); if (errors.length) console.log('page errors:', [...new Set(errors)].slice(0, 20)); process.exit(failed.length || errors.length ? 1 : 0);
