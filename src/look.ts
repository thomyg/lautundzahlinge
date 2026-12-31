// Seeing amounts (2026-12-31): which heap is more, and how many were there before the cloud came. No counting one by one:
// the pictures are gone too soon for that, or the two heaps are to be compared at a glance.
import { dots, pile } from './numbers.ts';

export interface LookHost {
  src(name: string): string; star(on: boolean): string; top: number; first: boolean;
  say(...keys: (string | number)[]): Promise<void>; tell(...keys: (string | number)[]): Promise<void>; wait(ms: number): Promise<void>;
  sfx: Record<'right' | 'boing', () => void>; mark(skill: string, ok: boolean): void; done(): Promise<void>;
}
/** Two amounts to compare: far apart at first, later neighbours. */
export function twoHeaps(top: number, round: number, random = Math.random): [number, number] {
  const gap = round < 2 && top > 5 ? 3 : 1 + Math.floor(random() * 2), small = 1 + Math.floor(random() * Math.max(1, top - gap)), big = Math.min(top, small + gap); return random() < 0.5 ? [small, big] : [big, small];
}
/** Three answers in a row of neighbours. */
export const around = (n: number, top: number, random = Math.random): number[] => { const low = Math.max(1, Math.min(top - 2, n - Math.floor(random() * 3))); return [low, low + 1, low + 2]; };
const ROUNDS = 5, THINGS = ['🍎', '🐟', '⭐', '🌷', '🍓'];
export async function openLook(h: LookHost) {
  const $ = (s: string) => document.querySelector<HTMLElement>('#look ' + s)!, top = Math.max(4, Math.min(10, h.top)); let last = 0;
  for (let k = 0; k < ROUNDS; k++) {
    $('.stars').innerHTML = Array.from({ length: ROUNDS }, (_, i) => h.star(i < k)).join(''); const field = $('.field'), row = $('.answers'); field.innerHTML = row.innerHTML = ''; let miss = 0, busy = false, over = false;
    if (k % 2 === 0) {
      const two = twoHeaps(top, k), less = k === 4, want = less ? Math.min(...two) : Math.max(...two), what = THINGS[k % 5]!, ask = () => h.say(less ? 'v_lk_less' : 'v_lk_more');
      // all things equally large in both heaps, or size would give the answer away
      field.innerHTML = two.map(n => `<button data-n="${n}" aria-label="Haufen">${pile(n, what, { box: [3, Math.ceil(Math.max(...two) / 3)] })}</button>`).join(''); void ask(); $('.big').onclick = () => void ask();
      await new Promise<void>(ok => field.querySelectorAll('button').forEach(b => (b.onclick = async () => {
        if (busy || over) return; const n = Number(b.dataset.n); if (!miss) h.mark('vergleich', n === want);
        if (n === want) { over = true; b.classList.add('yes'); h.sfx.right(); field.querySelectorAll('button').forEach(x => x.insertAdjacentHTML('beforeend', `<b>${x.dataset.n}</b>`)); await h.say('l_' + n, 500); return ok(); }
        miss++; busy = true; b.classList.add('no'); h.sfx.boing(); field.querySelectorAll('button b').forEach(x => x.remove()); field.querySelectorAll('button').forEach(x => x.insertAdjacentHTML('beforeend', `<b>${x.dataset.n}</b>`));
        setTimeout(() => { b.classList.remove('no'); busy = false; }, 700); await h.tell(...two.map(x => 'l_' + x), 200); await ask();
      })));
    } else {
      let n = last; while (n === last) n = 1 + Math.floor(Math.random() * top); last = n;
      let shown = 0; const flash = async () => { shown++; field.innerHTML = `<div class="peek">${dots(n)}</div>`; await h.wait(shown > 1 ? 3200 : n > 5 ? 2400 : 1700); if (!over) field.innerHTML = `<div class="peek covered"><img src="${h.src('cloud')}" alt=""></div>`; };
      if (h.first && k === 1) await h.say('v_lk_flash'); else void h.say('v_lk_flash'); await flash();
      row.innerHTML = around(n, top).map(x => `<button data-n="${x}"><img src="${h.src(String(x))}" alt=""><b>${x}</b></button>`).join(''); void h.say('v_lk_many'); $('.big').onclick = () => void flash(); field.onclick = () => void flash();
      await new Promise<void>(ok => row.querySelectorAll('button').forEach(b => (b.onclick = async () => {
        if (busy || over) return; const x = Number(b.dataset.n); if (!miss) h.mark('blitz', x === n);
        if (x === n) { over = true; b.classList.add('yes'); field.innerHTML = `<div class="peek">${dots(n)}</div>`; h.sfx.right(); await h.say('l_' + n, 500); return ok(); }
        miss++; busy = true; b.classList.add('no'); h.sfx.boing(); if (miss > 1) row.querySelector(`[data-n="${n}"]`)?.classList.add('hint'); setTimeout(() => { b.classList.remove('no'); b.classList.add('dim'); busy = false; }, 700); void h.say('l_' + x, 'v_again'); await flash();
      }))); field.onclick = null;
    }
  }
  $('.stars').innerHTML = h.star(true).repeat(ROUNDS); await h.done();
}
