import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ABACUS_LINES, BIG_NUMBERS, NUMBER_LINES, NUMBER_WORDS } from '../src/lines.ts';
import { twistDigits, twistNumber } from '../src/twist.ts';
import { lineNumber } from '../src/line.ts';
import { around, twoHeaps } from '../src/look.ts';
import { frameTask, layout, rodsFor, stagesFor, wrongAnswers } from '../src/abacus.ts';
import { bigNumbers, crossesTen, frames, makeGap, taskPile, way, related, needAt, skillOf, makeRow, makeTask, nearBig, swapped, topAt, numberOrder, numbersAt, numberWord, pile, dots } from '../src/numbers.ts';

test('every task is right, stays within the known numbers and respects the parents', () => {
  for (const max of [5, 10, 20, 100] as const) for (const minus of [true, false]) for (let k = 0; k < 16; k++) for (const r of [...numberOrder(max).slice(0, numbersAt(k, max)), ...bigNumbers(k, max)].map(Number)) for (let i = 0; i < 20; i++) for (const o of [{}, { op: '−' as const }, { sum: true }]) {
    const t = makeTask(r, k, { max, minus, abacus: 100 }, o), at = JSON.stringify({ t, max, minus, k, o });
    assert.equal(t.op === '+' ? t.a + t.b : t.op === '−' ? t.a - t.b : t.a, r, at); assert.equal(t.result, r);
    assert.ok(t.a <= topAt(k, max) && t.b <= max && t.a >= 0 && (!t.op || t.b >= 1), at);
    if (!minus) assert.notEqual(t.op, '−', at); if (k < 3 && !Object.keys(o).length) assert.equal(t.op, '', at);
  }
});
test('zero can be reached: something minus itself', () => assert.ok(Array.from({ length: 50 }, () => makeTask(0, 9, { max: 10, minus: true, abacus: 100 })).every(t => t.op === '−' && t.a === t.b)));
test('rows run in steps of one and miss an inner or last number', () => {
  for (let k = 0; k < 16; k++) for (let i = 0; i < 80; i++) { const { row, gap } = makeRow(k, 100), d = Number(row[1]) - Number(row[0]); assert.ok([1, 2, 5, 10].includes(Math.abs(d))); if (k < 11) assert.equal(Math.abs(d), 1); assert.ok(row.every(x => +x >= 1 && +x <= topAt(k, 100)), row.join()); row.forEach((x, j) => assert.equal(Number(x), Number(row[0]) + j * d)); assert.ok(gap >= 1 && gap < row.length); }
});
test('pictures show as many things as the number says', () => {
  for (let n = 0; n <= 10; n++) { assert.equal((pile(n, 'o').match(/<text/g) ?? []).length, n); assert.equal((dots(n).match(/#e5322d/g) ?? []).length, n); }
  assert.equal((pile(5, 'o', { gone: 2 }).match(/<path/g) ?? []).length, 2);
});
test('every number has its picture and every line its recording', () => {
  for (const f of [...numberOrder(10).map(n => `img/${n}.avif`), ...Object.keys({ ...NUMBER_LINES, ...NUMBER_WORDS, ...ABACUS_LINES, ...BIG_NUMBERS }).map(k => `sound/${k}.mp3`)]) assert.ok(existsSync(join(import.meta.dirname, '../assets', f)), f);
});
test('counting frame: every task is right, fits its rods and the parents\' limits', () => {
  for (const max of [5, 10] as const) for (const minus of [true, false]) for (const abacus of [10, 20, 100] as const) {
    const stages = stagesFor({ max, minus, abacus }); assert.ok(stages.length >= 2);
    for (const s of stages) { assert.ok(s.top <= abacus && (max === 10 || s.top <= 5), JSON.stringify(s)); for (let i = 0; i < 300; i++) {
      const t = frameTask(s, i, -1), at = JSON.stringify({ s, t }); assert.equal(t.result, t.op === '+' ? t.a + t.b : t.op === '−' ? t.a - t.b : t.a, at);
      assert.ok(Math.max(t.a, t.result) <= s.top && t.result >= 1 && t.a >= 1, at); if (s.cross) assert.ok(crossesTen(t), at); if (s.mixed) assert.ok(!crossesTen(t) && t.b >= 1, at); if (t.kind === 'fill') assert.ok(t.result % 10 === 0 && t.b < 10, at); if (!minus) assert.notEqual(t.op, '−', at); if (s.step === 10) assert.equal((t.a % 10) + (t.b % 10), 0, at);
      assert.equal(layout(t.a, rodsFor(s.top)).reduce((a, b) => a + b, 0), t.a, at);
      const w = wrongAnswers(t.result, s.top, s.step); assert.equal(new Set([t.result, ...w]).size, 3, at + w);
    } }
  }
});
test('German number words, and the trap of 47 and 74', () => { assert.deepEqual([12, 17, 21, 30, 66, 71, 100].map(numberWord), ['zwölf', 'siebzehn', 'einundzwanzig', 'dreißig', 'sechsundsechzig', 'einundsiebzig', 'hundert']); assert.ok(wrongAnswers(47, 100, 1).includes(74)); });
test('above ten: always two wrong answers, the turned number first, crossing tens only near the end', () => {
  for (let k = 9; k < 16; k++) for (const n of bigNumbers(k, 100).map(Number)) { const near = nearBig(n, k, 100); assert.ok(near.length >= 2 && !near.includes(String(n)), `${k} ${n} ${near}`); if (k > 11 && swapped(n)) assert.equal(near[0], String(swapped(n))); }
  for (let i = 0; i < 400; i++) { const t = makeTask(52, 12, { max: 100, minus: true, abacus: 100 }, { sum: true }); if (t.op === '+') assert.ok((t.a % 10) + (t.b % 10) <= 10); }
  for (let i = 0; i < 200; i++) { const n = twistNumber(0), d = twistDigits(n); assert.ok(n % 10 && n % 11 && n > 20 && n < 100); assert.ok(new Set(d).size === 4 && d.includes(n % 10) && d.includes(Math.floor(n / 10))); }
});
test('counting frame: all thirteen stages with the usual settings', () => { for (const max of [10, 20, 100] as const) assert.deepEqual(stagesFor({ max, minus: true, abacus: 100 }).map(s => s.id), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], String(max)); });
test('stepping over the ten can be seen', () => {
  const t = { a: 8, op: '+' as const, b: 5, result: 13 }; assert.ok(crossesTen(t)); assert.equal(taskPile(t, 'x'), frames(13, { split: 8 })); assert.equal((frames(13, { split: 8 }).match(/#4aa8f0/g) ?? []).length, 5);
  const m = taskPile({ a: 43, op: '−', b: 7, result: 36 }, 'x'); assert.equal((m.match(/stroke="#d2281e"/g) ?? []).length, 7); assert.equal((m.match(/<circle/g) ?? []).length, 13);
  for (let i = 0; i < 100; i++) { const g = makeGap(i % 16); assert.equal(g.a + g.b, g.result); assert.ok(g.b >= 1 && g.b <= 9 && g.a >= 1 && (i % 16 < 7 ? g.result >= 5 && g.result <= 9 : [10, 20].includes(g.result)), JSON.stringify(g)); }
});
test('late places ask for late sums, and more often for what is weak', () => {
  const set = { max: 100, minus: true, abacus: 100 } as const, hard = (k: number, r: number) => Array.from({ length: 200 }, () => makeTask(r, k, set, { sum: true }));
  assert.ok(hard(10, 9).every(t => Math.max(t.a, t.result) > 10)); assert.ok(hard(14, 30).every(t => Math.max(t.a, t.result) > 20));
  const share = (w: (s: string) => number) => Array.from({ length: 2000 }, () => makeTask(13, 10, set, { sum: true, weight: w })).filter(t => crossesTen(t)).length; assert.ok(share(s => (s === 'ueber' ? 2 : 1)) > share(() => 1) * 1.1);
});
test('comparing and seeing at a glance', () => { for (let top = 4; top <= 10; top++) for (let i = 0; i < 200; i++) { const [a, b] = twoHeaps(top, i % 5); assert.ok(a !== b && Math.min(a, b) >= 1 && Math.max(a, b) <= top); const n = 1 + (i % top), x = around(n, top); assert.ok(x.includes(n) && x[0]! >= 1 && x[2]! <= top, `${n} ${x}`); } });
test('the way over the ten in words', () => { assert.deepEqual(way({ a: 49, op: '+', b: 5, result: 54 }), ['l_49', 'l_plus', 'l_1', 'l_gleich', 'l_50', 'v_way_rest', 'l_plus', 'l_4']); assert.deepEqual(way({ a: 43, op: '−', b: 7, result: 36 }).slice(4), ['l_40', 'v_way_rest', 'l_minus', 'l_4']); assert.deepEqual(way({ a: 4, op: '+', b: 3, result: 7 }), []); });
test('full tens are opened, not taken nothing from', () => { assert.deepEqual(way({ a: 20, op: '−', b: 3, result: 17 }), ['v_way_open', 'l_10', 'l_minus', 'l_3', 'l_gleich', 'l_7', 'v_way_so', 'l_17']); for (let a = 11; a <= 99; a++) for (let b = 1; b < 10; b++) for (const op of ['+', '−'] as const) assert.ok(!way({ a, op, b, result: op === '+' ? a + b : a - b }).includes('l_0'), `${a}${op}${b}`); });
test('related sums are right and need the same numbers', () => { for (let i = 0; i < 200; i++) { const t = makeTask(8, 7, { max: 10, minus: true, abacus: 100 }, { sum: true }), r = related(t, true); if (!r) continue; assert.equal(r.op === '+' ? r.a + r.b : r.a - r.b, r.result); assert.equal(new Set([t.a, t.b, t.result, r.a, r.b, r.result]).size <= 3, true); assert.notDeepEqual(r, t); } });
test('no gate waits for sums that never come', () => {
  for (const max of [5, 10, 20, 100] as const) for (const minus of [true, false]) for (let k = 9; k < 16; k++) {
    const need = needAt(k, max); if (!need) continue; const pool = [...numberOrder(max).slice(0, numbersAt(k, max)), ...bigNumbers(k, max)].map(Number); let hit = 0;
    for (let i = 0; i < 600; i++) if (need.test(skillOf(makeTask(pool[i % pool.length]!, k, { max, minus, abacus: 100 }, {})))) hit++;
    assert.ok(hit > 60, `up to ${max}, minus ${minus}, region ${k}: ${hit} of 600`);
  }
  assert.equal(needAt(9, 5), null); assert.equal(needAt(15, 10), null);
});
test('number line asks for what is not written on it', () => { for (const top of [10, 20, 100]) for (let i = 0; i < 200; i++) { const n = lineNumber(top, 3); assert.ok(n > 0 && n < top && n !== 3 && n % (top === 100 ? 10 : 5) !== 0); } });
