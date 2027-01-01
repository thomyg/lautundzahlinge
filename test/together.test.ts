import assert from 'node:assert/strict';
import { test } from 'node:test';
import { roles, stationsFor, type Player } from '../src/duo.ts';
import { visit } from '../src/pup.ts';

const p = (o: Partial<Player>): Player => ({ id: 'a', name: 'A', word: 'a', picture: '', letters: 0, reads: [], counts: 3, ...o }), heard = ['maus', 'ball', 'kuh', 'bus', 'eis', 'hut'];
test('the older one reads, without birthdays the one with more letters', () => {
  const old = p({ id: 'old', birthday: '2015-03-04' }), young = p({ id: 'young', birthday: '2018-09-12', letters: 9 });
  assert.equal(roles([young, old])[0].id, 'old'); assert.equal(roles([old, young])[0].id, 'old'); assert.equal(roles([p({ id: 'x' }), young])[0].id, 'young');
});
test('four stations, each with one right answer, within reach of both', () => {
  for (let i = 0; i < 300; i++) for (const reads of [[], ['lama', 'oma', 'limo', 'sofa']]) for (const counts of [3, 5, 10, 100]) {
    const all = stationsFor({ reads }, { counts }, heard); assert.deepEqual(all.map(s => s.kind), ['find', 'count', 'find', 'count']);
    for (const s of all) if (s.kind === 'find') { assert.equal(s.cards.length, 4); assert.equal(new Set(s.cards).size, 4); assert.ok(s.cards.includes(s.word)); assert.equal(s.read, reads.length > 0); if (s.read) assert.ok(reads.includes(s.word)); }
      else { assert.ok(s.cards.includes(s.n) && s.n >= 2 && s.n <= Math.min(10, counts)); assert.ok(s.cards.every(n => n >= 1)); assert.equal(new Set(s.cards).size, 3); }
    assert.notEqual((all[0] as any).word, (all[2] as any).word); assert.notEqual((all[1] as any).n, (all[3] as any).n);
  }
});
test('the puppy eats first and sleeps last, and never wants more than five', () => {
  for (let i = 0; i < 300; i++) for (const n of [0, 2, 6, 99]) { const v = visit(n); assert.equal(v[0]!.kind, 'food'); assert.equal(v.at(-1)!.kind, 'sleep'); assert.deepEqual(v.map(x => x.kind).sort(), ['ball', 'food', 'hide', 'sleep', 'wash']);
    const f = v[0]!; if (f.kind === 'food') { assert.ok(f.n >= 2 && f.n <= (n ? 5 : 3)); assert.ok(!f.others.includes(f.food)); } for (const b of v) if (b.kind === 'ball') assert.ok(!b.others.includes(b.color)); }
});
