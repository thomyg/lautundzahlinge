import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { HOW, LINES } from '../src/lines.ts';
import { letterInsight, numberInsight, count, right, weightOf } from '../src/insight.ts';
import { blendTask, forEars, endTask, inSounds } from '../src/ear.ts';
import { slideChoices } from '../src/slide.ts';
import { BUILTIN, ORDER, RHYMES, rhymeOf, sounds, soundAt, cut, TEAMS, SYLLABLES, canSpell, draw, isMute, knownAt, levelCap, levelOf, mergeWords, readable, startLetter } from '../src/words.ts';

test('all letters and the five teams come up, each once, with picture, sound and hint', () => {
  assert.equal([...ORDER].sort().join(''), [...'abcdefghijklmnopqrstuvwxyzäöüß' + Object.keys(TEAMS).join('')].sort().join('')); assert.equal(knownAt(15), 35);
  for (const l of ORDER) { assert.ok(HOW[l], l); for (const f of [`img/${TEAMS[l] ? 'team_' + TEAMS[l] : l}.avif`, `sound/l_${l}.mp3`]) assert.ok(existsSync(join(import.meta.dirname, '../assets', f)), f); }
});
test('every word, line and syllable has a recording', () => {
  for (const k of [...BUILTIN.map(b => 'w_' + b.w), ...Object.keys(LINES), ...SYLLABLES.map(s => 's_' + s)]) assert.ok(existsSync(join(import.meta.dirname, `../assets/sound/${k}.mp3`)), k);
});
test('every region has a word for its gate at every difficulty', () => {
  for (let k = 0; k < 16; k++) for (const d of ['auto', 1, 2, 3] as const) assert.ok(readable(mergeWords([]), [...ORDER].slice(0, knownAt(k)), levelCap(d, k), 3).length, `region ${k} ${d}`);
});
test('words are not harder than the cap while enough easy ones are there', () => assert.ok(readable(mergeWords([]), [...ORDER], 1, 3).every(p => p.level === 1)));
test('clusters are heard only, silent letters are silent', () => {
  for (const w of ['jacke', 'fuchs', 'stein', 'feuer', 'hund', 'zug']) assert.equal(canSpell(w), false, w);
  for (const w of ['mama', 'hut', 'anna', 'zahn', 'haus', 'schule', 'fisch', 'eis', 'ziege']) assert.equal(canSpell(w), true, w);
  assert.deepEqual([...'hurrah'].map((_, i) => isMute('hurrah', i)), [false, false, false, true, false, true]);
  assert.equal(isMute('uhu', 1), false); assert.equal(startLetter('schuh'), 'σ'); assert.equal(startLetter('auto'), 'α'); assert.equal(startLetter('stein'), null); assert.equal(sounds('schuh'), 'σuh'); assert.equal(startLetter('vogel'), 'v');
  assert.equal(levelOf('oma'), 1); assert.equal(levelOf('salami'), 2); assert.equal(levelOf('elefant'), 3);
});
test('never more than two new letters at a time', () => { for (let k = 1; k < 16; k++) assert.ok(knownAt(k) - knownAt(k - 1) <= (k < 14 ? 2 : 3), String(k)); });
test('rhymes rhyme, and no wrong card does', () => {
  for (const g of RHYMES) for (const w of g) { assert.ok(BUILTIN.some(b => b.w === w), w); assert.equal(rhymeOf(w), rhymeOf(g[0]!), g.join()); }
  assert.equal(rhymeOf('dose'), rhymeOf('rose')); assert.equal(rhymeOf('elefant'), rhymeOf('hand')); assert.notEqual(rhymeOf('nase'), rhymeOf('rose'));
});
test('what the parents read', () => {
  const l = letterInsight({ 'n:m': 4, 'g:m': 6, 'days:m': 2, 'n:a': 5, 'g:a': 9, 'days:a': 1, 'n:b': 3, 'n:p': 3, 'due:b': 2, 'mix:bp': 3, 'ok:lesen': 7 }); assert.deepEqual(l.sure, ['M', 'Wörter lesen']); assert.ok(l.learning.includes('A'), 'one day is not enough'); assert.match(l.stuck[0]!, /B und P/); assert.match(l.tip, /B .*ganz kurz.*nicht „be“/); assert.match(letterInsight({ 'n:m': 2, 'due:m': 2 }).tip, /lang/);
  const n = numberInsight({ 'ok:plus10': 9, 'no:plus10': 1, 'ok:ueber': 1, 'no:ueber': 4, 'due:47': 2 }); assert.deepEqual(n.sure, ['Plus bis 10']); assert.match(n.stuck.join(), /über den Zehner.*47/); assert.match(n.tip, /auffüllen/); const seen = numberInsight({ 'ok:plus10bild': 9, 'ok:plus10': 1, 'no:plus10': 1 }); assert.deepEqual(seen.sure, ['Plus bis 10 mit Bild']); assert.deepEqual(seen.learning, ['Plus bis 10']);
  assert.equal(weightOf({ 'ok:ueber': 1, 'no:ueber': 4 }, 'ueber'), 2); assert.equal(weightOf({ 'ok:plus10': 9 }, 'plus10'), 0.5); const d = { ...right({ 'due:m': 1 }, 'm', 5) }; assert.deepEqual(d, { 'g:m': 1, 'due:m': 0, 'last:m': 5, 'days:m': 1 }); assert.equal(right(d, 'm', 5)['days:m'], undefined); assert.equal(right(d, 'm', 6)['days:m'], 2);
  for (const b of BUILTIN) { const c = cut(b.w); if (b.beats > 1 && b.w !== 'überraschung') assert.equal(c?.length, b.beats, b.w); }
  let s: Record<string, number> = {}; for (let i = 0; i < 40; i++) s = { ...s, ...count(s, 'plus', i > 9) }; assert.ok(s['no:plus']! < 5 && s['ok:plus']! > 10);
});
test('sliding syllables: the wrong ones share a letter', () => { for (let i = 0; i < 50; i++) { const c = slideChoices('ma', ['ma', 'mo', 'sa', 'lu', 'li'], 3); assert.equal(new Set(c).size, 3); assert.ok(c.includes('ma') && c.includes('mo')); } });
test('a word with a family photo comes about three times as often', () => {
  const words = mergeWords([{ w: 'oma', photo: 'x.jpg' }]).filter(p => ['oma', 'opa'].includes(p.w)); let own = 0;
  for (let i = 0; i < 4000; i++) if (draw(words, () => 0, () => i / 4000)!.w === 'oma') own++;
  assert.equal(own, 3000);
});
test('two kinds of ch', () => { assert.equal(soundAt(sounds('milch'), 3), 'l_χ'); assert.equal(soundAt(sounds('buch'), 2), 'l_χa'); assert.equal(soundAt(sounds('koch'), 2), 'l_χa'); });
test('listening: tasks have one right picture, and the end of the word is what is heard', () => {
  assert.deepEqual(inSounds('maus'), ['l_m', 'l_α', 'l_s']); assert.deepEqual(inSounds('kuh'), ['l_k', 'l_u']); const words = mergeWords([]).filter(p => canSpell(p.w) && forEars(p.w) && p.level < 3).map(p => p.w), ss = (x: string) => (x === 'l_ß' ? 'l_s' : x); assert.ok(!words.includes('uhr'));
  for (let i = 0; i < 300; i++) { const b = blendTask(words); assert.equal(new Set(b.cards).size, 3); assert.ok(b.cards.includes(b.word)); const e = endTask(words)!; const end = (w: string) => ss(inSounds(w).at(-1)!); assert.equal(end(e.word), end(e.mate)); assert.equal(e.cards.filter(w => end(w) === end(e.word)).length, 1, JSON.stringify(e)); assert.ok(!e.cards.includes(e.word)); }
});
