// Post from a Lautling (2026-12-31), for the late places: a short list to read, word by word, as on a shopping list.
// The child taps the pictures in the order of the words. Nobody reads it aloud unless a word is tapped.
import { isMute, label, lookAlike, soundAt, sounds } from './words.ts';

export interface LetterHost {
  src(name: string): string; star(on: boolean): string; words: string[]; pic(w: string): string; from: string; first: boolean;
  say(...keys: (string | number)[]): Promise<void>; tell(...keys: (string | number)[]): Promise<void>; wait(ms: number): Promise<void>;
  sfx: Record<'right' | 'boing' | 'fly', () => void>; mark(skill: string, ok: boolean): void; read(w: string): void; done(): Promise<void>;
}
/** Three words to read and two more pictures that look tempting. */
export function letterOf(words: string[], random = Math.random): { list: string[]; pictures: string[] } {
  const all = [...words].sort(() => random() - 0.5), list = all.slice(0, 3), rest = all.slice(3).sort((a, b) => Math.max(...list.map(w => lookAlike(w, b))) - Math.max(...list.map(w => lookAlike(w, a)))).slice(0, 2);
  return { list, pictures: [...list, ...rest].sort(() => random() - 0.5) };
}
const ROUNDS = 2;
export async function openLetter(h: LetterHost) {
  const $ = (s: string) => document.querySelector<HTMLElement>('#letter ' + s)!; let seen: string[] = [];
  for (let k = 0; k < ROUNDS; k++) {
    const pool = h.words.filter(w => !seen.includes(w)), { list, pictures } = letterOf(pool.length >= 5 ? pool : h.words); seen = [...seen, ...list];
    $('.stars').innerHTML = Array.from({ length: ROUNDS }, (_, i) => h.star(i < k)).join('');
    $('.paper').innerHTML = `<img src="${h.src(h.from)}" alt="">` + list.map((w, i) => `<button data-i="${i}"><em>🔊</em>${[...sounds(w)].map((s, j) => `<span class="${isMute(sounds(w), j) ? 'mute' : ''}">${label(s, j > 0)}</span>`).join('')}</button>`).join('');
    $('.pictures').innerHTML = pictures.map(w => `<button data-w="${w}">${h.pic(w)}</button>`).join(''); const lines = $('.paper').querySelectorAll('button');
    const spellOut = (i: number) => { const s = sounds(list[i]!); return h.say(...[...s].flatMap((_, j) => (isMute(s, j) ? [] : [soundAt(s, j)]))); };
    $('.big').onclick = () => void h.say('v_letter'); if (k === 0) void h.say('v_letter');
    for (const [i, w] of list.entries()) {
      lines.forEach((b, j) => { b.classList.toggle('now', j === i); b.onclick = () => void spellOut(j); });
      await new Promise<void>(ok => {
        let miss = 0, busy = false; let quiet = 0; const idle = setInterval(() => { // a child that hesitates gets the sounds, then a glowing picture
          if (!$('.paper').isConnected || !document.querySelector('#letter.on') || lines[i]!.classList.contains('done')) return clearInterval(idle);
          quiet++; lines[i]!.classList.add('look'); setTimeout(() => lines[i]!.classList.remove('look'), 1600); void spellOut(i); if (quiet > 1) $(`.pictures [data-w="${w}"]`).classList.add('hint'); }, 10_000);
        if (h.first && k === 0 && i === 0) { const hand = Object.assign(document.createElement('div'), { className: 'finger', textContent: '👆' }), from = lines[0]!.getBoundingClientRect(), to = $(`.pictures [data-w="${w}"]`).getBoundingClientRect(); document.querySelector('#letter')!.append(hand);
          hand.animate([{ transform: `translate(${from.left + 40}px,${from.top + 20}px)` }, { transform: `translate(${from.left + 40}px,${from.top + 20}px)`, offset: 0.3 }, { transform: `translate(${to.left + to.width / 2}px,${to.top + to.height / 2}px)` }], { duration: 2600, easing: 'ease-in-out' }).onfinish = () => hand.remove(); }
        $('.pictures').querySelectorAll('button').forEach(b => (b.onclick = async () => {
          if (busy || b.classList.contains('used')) return; busy = true; const right = b.dataset.w === w; if (!miss) h.mark('lesen', right);
          if (right) { clearInterval(idle); b.classList.add('used'); lines[i]!.classList.replace('now', 'done'); lines[i]!.insertAdjacentHTML('beforeend', `<i>${h.pic(w)}</i>`); h.sfx.right(); h.read(w); $('.pictures').classList.add('wait'); await h.say('w_' + w, 150); $('.pictures').classList.remove('wait'); return ok(); }
          miss++; h.sfx.boing(); b.classList.add('no'); setTimeout(() => { b.classList.remove('no'); busy = false; }, 700); if (miss > 1) $(`.pictures [data-w="${w}"]`).classList.add('hint'); await h.tell('w_' + b.dataset.w, 150, 'v_oops'); await spellOut(i);
        }));
      });
    }
    await h.wait(500);
  }
  $('.stars').innerHTML = h.star(true).repeat(ROUNDS); await h.done();
}
