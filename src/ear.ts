// Only for the ears (2026-12-31): no letter is shown. First sounds melt into a word, then two words are heard that end alike.
// This is what reading rests on, and it can be done long before the letters are known.
import { isMute, soundAt, sounds, soundsSame } from './words.ts';

export interface EarHost {
  star(on: boolean): string; words: string[]; pic(w: string): string; src(name: string): string; first: boolean;
  say(...keys: (string | number)[]): Promise<void>; tell(...keys: (string | number)[]): Promise<void>; wait(ms: number): Promise<void>;
  sfx: Record<'right' | 'boing', () => void>; mark(skill: string, ok: boolean): void; done(): Promise<void>;
}
/** The word in single sounds, silent letters left out: m, au, s. */
export const inSounds = (w: string): string[] => { const s = sounds(w); return [...s].flatMap((_, i) => (isMute(s, i) ? [] : [soundAt(s, i)])); };
/** At the end of Uhr or Tor nobody hears an r, rather a short a: such words are not for the ears alone. */
export const forEars = (w: string) => !/r$/.test(w);
const alike = (a: string, b: string) => a === b || soundsSame(a.slice(2), b.slice(2)); // Bus and Fuß end alike
const lastOf = (w: string) => inSounds(w).at(-1)!, firstOf = (w: string) => inSounds(w)[0]!;
/** The word to find and two others: with the same first sound where there are any, so that one has to listen to the end. */
export function blendTask(words: string[], random = Math.random): { word: string; cards: string[] } {
  const short = words.filter(w => inSounds(w).length <= 4), from = short.length >= 4 ? short : words, word = from[Math.floor(random() * from.length)]!;
  const others = from.filter(w => w !== word).map(w => [w, (firstOf(w) === firstOf(word) ? 2 : 0) + random()] as const).sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 2);
  return { word, cards: [word, ...others].sort(() => random() - 0.5) };
}
/** A word, one that ends with the same sound, and two that do not. Null when no pair is there. */
export function endTask(words: string[], random = Math.random): { word: string; mate: string; cards: string[] } | null {
  const plain = words.filter(w => !/e[rln]?$/.test(w)), mixed = [...plain].sort(() => random() - 0.5);
  for (const word of mixed) { const mate = mixed.find(w => w !== word && alike(lastOf(w), lastOf(word))), no = mixed.filter(w => !alike(lastOf(w), lastOf(word))).slice(0, 2); if (mate && no.length === 2) return { word, mate, cards: [mate, ...no].sort(() => random() - 0.5) }; }
  return null;
}
const ROUNDS = 4;
export async function openEar(h: EarHost) {
  const $ = (s: string) => document.querySelector<HTMLElement>('#ear ' + s)!; let last = '';
  for (let k = 0; k < ROUNDS; k++) {
    const end = k >= 2 ? endTask(h.words) : null; let blend = blendTask(h.words); while (blend.word === last && h.words.length > 3) blend = blendTask(h.words); last = blend.word;
    const right = end ? end.mate : blend.word, cards = end ? end.cards : blend.cards, slow = inSounds(right).flatMap(s => [s, 180]);
    $('.stars').innerHTML = Array.from({ length: ROUNDS }, (_, i) => h.star(i < k)).join('');
    $('.model').innerHTML = end ? h.pic(end.word) : `<img src="${h.src('shell')}" alt="">`; $('.row').innerHTML = cards.map(w => `<button data-w="${w}">${h.pic(w)}</button>`).join('');
    const ask = () => (end ? h.say('v_ear_end', 'w_' + end.word, 200, lastOf(end.word)) : h.say(...slow));
    $('.big').onclick = $('.model').onclick = () => void ask();
    await new Promise<void>(ok => {
      let miss = 0, busy = false;
      $('.row').querySelectorAll('button').forEach(b => (b.onclick = async () => {
        if (busy) return; busy = true; const w = b.dataset.w!; if (!miss) h.mark(end ? 'auslaut' : 'hoeren', w === right);
        if (w === right) { b.classList.add('yes'); h.sfx.right(); await h.say(...(end ? ['w_' + end.word, 200, 'w_' + w, 200, lastOf(w)] : ['w_' + w]), 350); return ok(); }
        miss++; h.sfx.boing(); b.classList.add('no'); setTimeout(() => { b.classList.remove('no'); b.classList.add('dim'); busy = false; }, 700); if (miss > 1) $(`.row [data-w="${right}"]`).classList.add('hint');
        await h.tell('w_' + w, 200, ...(end ? [lastOf(w), 200] : []), 'v_oops'); await ask();
      }));
      void (async () => { if (k === 0 || (end && k === 2)) await h.tell(end ? 200 : 'v_ear_blend', 200); await ask(); })();
    });
  }
  $('.stars').innerHTML = h.star(true).repeat(ROUNDS); await h.done();
}
