// The number line (2026-12-31): where does 47 live? Between 40 and 50, nearer to 50. The frog 4 hops to where the child taps.

export interface LineHost {
  src(name: string): string; star(on: boolean): string; top: 10 | 20 | 100; first: boolean;
  say(...keys: (string | number)[]): Promise<void>; tell(...keys: (string | number)[]): Promise<void>; wait(ms: number): Promise<void>;
  sfx: Record<'right' | 'boing' | 'fly', () => void>; mark(skill: string, ok: boolean): void; done(): Promise<void>;
}
/** How far off still counts: a finger is no needle, and an estimate is what is wanted. */
export const reachOf = (top: number) => (top === 100 ? 4 : top === 20 ? 1 : 0.6);
/** Full tens and fives are given on the line; asked is what lies between. */
export function lineNumber(top: number, last: number, random = Math.random): number { for (;;) { const n = 1 + Math.floor(random() * (top - 1)); if (n !== last && n % (top === 100 ? 10 : 5)) return n; } }
const ROUNDS = 4;
export async function openLine(h: LineHost) {
  const $ = (s: string) => document.querySelector<HTMLElement>('#line_ ' + s)!, step = h.top === 100 ? 10 : h.top === 20 ? 5 : 1; let last = 0;
  const at = (n: number) => `${4 + (n / h.top) * 92}%`, track = $('.track_');
  for (let k = 0; k < ROUNDS; k++) {
    const n = (last = lineNumber(h.top, last)), ask = () => h.say(...(h.first && k === 0 ? ['v_line'] : ['v_line_find']), 'l_' + n); let miss = 0, busy = false;
    $('.stars').innerHTML = Array.from({ length: ROUNDS }, (_, i) => h.star(i < k)).join(''); $('.sought').textContent = String(n);
    track.innerHTML = Array.from({ length: h.top + 1 }, (_, i) => (h.top === 100 && i % 5 ? '' : `<i class="${i % step ? '' : 'tall'}" style="left:${at(i)}">${i % step === 0 && (h.top > 10 || i === 0 || i === 5 || i === 10) ? `<b>${i}</b>` : ''}</i>`)).join('') + `<img class="frog" src="${h.src('4')}" alt="" style="left:${at(0)}">`;
    $('.big').onclick = $('.sought').onclick = () => void ask(); void ask();
    await new Promise<void>(ok => {
      $('.lane').onpointerdown = async e => {
        if (busy) return; busy = true; const box = track.getBoundingClientRect(), x = ((e.clientX - box.left) / box.width - 0.04) / 0.92, guess = Math.max(0, Math.min(h.top, Math.round(x * h.top))), frog = $('.frog'), good = Math.abs(x * h.top - n) <= reachOf(h.top);
        frog.style.left = at(good ? n : guess); h.sfx.fly(); if (!miss) h.mark('strahl', good); await h.wait(450);
        if (good) { track.insertAdjacentHTML('beforeend', `<i class="goal" style="left:${at(n)}"><b>${n}</b></i>`); h.sfx.right(); await h.say('l_' + n, 500); return ok(); }
        miss++; h.sfx.boing(); track.insertAdjacentHTML('beforeend', `<i class="was" style="left:${at(guess)}"><b>${guess}</b></i>`);
        // then where it lies: between which tens
        const low = Math.floor(n / step) * step; if (miss > 0 && h.top > 10) track.insertAdjacentHTML('afterbegin', `<u style="left:${at(low)};width:${(step / h.top) * 92}%"></u>`); if (miss > 1) track.insertAdjacentHTML('beforeend', `<i class="goal hintline" style="left:${at(n)}"></i>`);
        busy = false; await h.tell('l_' + guess, 200, ...(h.top > 10 ? ['v_line_between', 'l_' + low, 'v_line_and', 'l_' + (low + step), 200] : []), 'l_' + n);
      };
    });
    $('.lane').onpointerdown = null;
  }
  $('.stars').innerHTML = h.star(true).repeat(ROUNDS); await h.done();
}
