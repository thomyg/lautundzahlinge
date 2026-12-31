// The swapped numbers (2026-12-31): "siebenundvierzig" is said ones first but written tens first.
// The child hears the number and puts the ones on the right, then the tens on the left, the way it is spoken.
import { pile, swapped } from './numbers.ts';

export interface TwistHost {
  src(name: string): string; star(on: boolean): string; first: boolean;
  say(...keys: (string | number)[]): Promise<void>; tell(...keys: (string | number)[]): Promise<void>; wait(ms: number): Promise<void>;
  sfx: Record<'right' | 'boing', () => void>; slip(n: string, x: string): void; hit(): void; done(): Promise<void>;
}
/** A number whose digits differ, so that turning it round is a real mistake. */
export function twistNumber(last: number, random = Math.random): number { for (;;) { const n = 21 + Math.floor(random() * 78); if (swapped(n) && n !== last) return n; } }
export function twistDigits(n: number, random = Math.random): number[] {
  const own = [n % 10, Math.floor(n / 10)], rest = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => !own.includes(d)).sort(() => random() - 0.5).slice(0, 2);
  return [...own, ...rest].sort(() => random() - 0.5);
}
const ROUNDS = 4;
export async function openTwist(h: TwistHost) {
  const $ = (s: string) => document.querySelector<HTMLElement>('#twist ' + s)!; let last = 0;
  for (let k = 0; k < ROUNDS; k++) {
    const n = (last = twistNumber(last)), ones = n % 10, tens = Math.floor(n / 10);
    $('.stars').innerHTML = Array.from({ length: ROUNDS }, (_, i) => h.star(i < k)).join('');
    $('.places').innerHTML = `<div class="tens"><i></i><b></b></div><div class="ones"><i><svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="5" fill="#ffd21f" stroke="#23304a" stroke-width="1.6"/></svg></i><b></b></div>`;
    $('.places .tens i').innerHTML = '<svg viewBox="0 0 14 68"><rect x="3" y="4" width="8" height="60" rx="3" fill="#f0685e" stroke="#23304a" stroke-width="1.6"/><path d="M3 10h8M3 16h8M3 22h8M3 28h8M3 34h8M3 40h8M3 46h8M3 52h8M3 58h8" stroke="#23304a" stroke-width=".8"/></svg>';
    $('.picture').innerHTML = '';
    $('.tray').innerHTML = twistDigits(n).map(d => `<button data-d="${d}" aria-label="${d}"><img src="${h.src(String(d))}" alt=""><b>${d}</b></button>`).join('');
    for (const [place, digit, line] of [['ones', ones, 'v_tw_ones'], ['tens', tens, 'v_tw_tens']] as const) {
      const ask = () => h.say(line, 200, 'l_' + n); $('.' + place).classList.add('now'); $('.tray').classList.remove('resting');
      await new Promise<void>(ok => {
        let busy = false, miss = 0; $('.big').onclick = () => { if (!busy) void ask(); };
        $('.tray').querySelectorAll('button').forEach(b => (b.onclick = async () => {
          if (busy) return; busy = true; const d = Number(b.dataset.d);
          if (d === digit) { if (!miss && place === 'tens') h.hit(); $(`.${place} b`).textContent = String(d); $('.' + place).classList.replace('now', 'filled'); b.disabled = true; h.sfx.right(); $('.tray').classList.add('resting'); $('.tray').querySelectorAll('.hint').forEach(x => x.classList.remove('hint')); await h.say(place === 'ones' ? 'l_' + d : 'l_' + d * 10, 150); return ok(); }
          miss++; if (d === (place === 'ones' ? tens : ones)) h.slip(String(n), String(swapped(n))); // any other digit was misheard, not swapped
          h.sfx.boing(); b.classList.add('no'); $('.picture').innerHTML = pile(n, ''); setTimeout(() => { b.classList.remove('no'); busy = false; }, 700);
          if (miss > 1) $(`.tray [data-d="${digit}"]`).classList.add('hint'); await h.tell('l_' + d, 150, 'v_again'); await ask();
        }));
        void h.say(...(h.first && k === 0 && place === 'ones' ? ['v_twist', 250] : []), line, 200, 'l_' + n);
      });
    }
    $('.picture').innerHTML = pile(n, ''); $('.places').classList.add('sing'); await h.say('l_' + ones, 'l_' + tens * 10, 300, 'l_' + n, 500); $('.places').classList.remove('sing');
  }
  $('.stars').innerHTML = h.star(true).repeat(ROUNDS); await h.done();
}
