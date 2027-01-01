import assert from 'node:assert/strict';
import { test } from 'node:test';
import { birthdayNow, validDate } from '../src/cake.ts';
import { isQuests, questsFor } from '../src/hunt.ts';

test('a hunt has three things, from what the child knows, none twice', () => {
  for (let i = 0; i < 300; i++) {
    const few = questsFor(['m', 'a'], false, 10), many = questsFor([...'masolinefbhruwktχxyq'], false, 10), count = questsFor([], true, 5);
    for (const q of [few, many, count, questsFor([], false, 10), questsFor([...'oineu'], false, 10).concat().slice(0, 3)]) assert.equal(new Set(q.map(x => x.kind + x.what)).size, q.length);
    assert.ok([few, many, count, questsFor([], false, 10)].every(isQuests)); assert.ok(few.filter(q => q.kind === 'sound').every(q => 'ma'.includes(q.what as string)));
    assert.equal(many.filter(q => q.kind === 'sound').length, 2); assert.ok(many.every(q => !'χxyqoiu'.includes(String(q.what)))); assert.ok(count.filter(q => q.kind === 'count').every(q => (q.what as number) <= 5));
    assert.equal(questsFor([...'oineu'], false, 10).length, 3, 'also when no known sound is easy to find at home');
  }
  assert.ok(!isQuests([{ kind: 'sound', what: 'q' }])); assert.ok(!isQuests(null));
});
test('the birthday comes on the day and up to six days later, also over new year', () => {
  const on = (d: string, y: number, m: number, day: number) => birthdayNow(d, new Date(y, m - 1, day, 23, 30));
  assert.deepEqual(on('2018-09-12', 2027, 9, 12), { age: 9, year: 2027 }); assert.deepEqual(on('2018-09-12', 2027, 9, 18), { age: 9, year: 2027 });
  for (const day of [11, 19]) assert.equal(on('2018-09-12', 2027, 9, day), null); assert.deepEqual(on('2019-12-30', 2027, 1, 2), { age: 7, year: 2026 });
  assert.deepEqual(on('2024-02-29', 2027, 3, 1), { age: 3, year: 2027 }); assert.equal(on('2027-01-01', 2027, 1, 1), null); assert.equal(birthdayNow(undefined, new Date()), null);
  assert.ok(validDate('2018-09-12')); for (const bad of ['2018-02-31', '12.9.2018', '', 5, undefined, '2018-13-01', '0002-09-12', '2099-01-01']) assert.ok(!validDate(bad), String(bad));
});
