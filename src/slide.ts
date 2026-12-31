// Sounding together (2026-12-31): two letters slide into each other and become a syllable. First the child hears what comes
// out and picks the ball that says it; then the other way round, it hears a syllable and finds the written one.
export interface SlideHost {
  src(name: string): string; star(on: boolean): string; syllables: string[]; first: boolean;
  say(...keys: (string | number)[]): Promise<void>; tell(...keys: (string | number)[]): Promise<void>; wait(ms: number): Promise<void>;
  sfx: Record<'right' | 'boing' | 'fly', () => void>; slip(a: string, b: string): void; mark(ok: boolean): void; done(): Promise<void>;
}
/** Wrong answers share a letter with the right one where that is possible: only reading both letters helps. */
export function slideChoices(right: string, all: string[], count: number, random = Math.random): string[] {
  const near = all.filter(s => s !== right).map(s => [s, (s[0] === right[0] ? 2 : 0) + (s[1] === right[1] ? 1.5 : 0) + random()] as const).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  return [right, ...near.slice(0, count - 1)].sort(() => random() - 0.5);
}
const EAR = '<svg viewBox="0 0 24 24" fill="none" stroke="#23304a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5v5h4l5 4.5V5L7 9.5z" fill="#23304a"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6a8.5 8.500 0 0 1 0 12"/></svg>';
const ROUNDS = 4;
/** Three different speakers: listening to one must not look like the button for listening again. */
const SPEAKERS = ['mush', 'shell', 'egg'];
export async function openSlide(h: SlideHost) {
  const $ = (s: string) => document.querySelector<HTMLElement>('#slide ' + s)!; let last = '';
  for (let k = 0; k < ROUNDS; k++) {
    const pool = h.syllables.filter(s => s !== last), right = pool[Math.floor(Math.random() * pool.length)]!, read = k < 2; last = right;
    $('.stars').innerHTML = Array.from({ length: ROUNDS }, (_, i) => h.star(i < k)).join('');
    const track = $('.track'), cards = $('.cards'); cards.innerHTML = ''; track.className = 'track' + (read ? '' : ' hidden');
    track.innerHTML = [...right].map(l => `<div data-l="${l}"><img src="${h.src(l)}" alt=""><b>${l.toUpperCase()}</b></div>`).join('');
    /** Both sounds, closer each time, never the finished syllable: that is for the child to find. */
    const slide = async () => { track.classList.remove('joined'); for (const [i, l] of [...right].entries()) { track.children[i]!.classList.add('sing'); setTimeout(() => track.children[i]?.classList.remove('sing'), 900); await h.tell('l_' + l); } h.sfx.fly(); track.classList.add('joined'); await h.wait(450); };
    const choices = slideChoices(right, h.syllables, h.syllables.length > 2 ? 3 : 2), show = () => {
      cards.innerHTML = choices.map(s => `<button data-s="${s}" aria-label="${read ? 'Kugel hören' : s}">${read ? `<img src="${h.src(SPEAKERS[choices.indexOf(s)]!)}" alt=""><i>${EAR}</i>` : `${s.toUpperCase()}<small>${s}</small>`}</button>`).join(''); };
    const offer = async () => { if (!read) return h.say('v_slide_find', 150, 's_' + right); for (const b of cards.children) { b.classList.add('lift'); setTimeout(() => b.classList.remove('lift'), 900); await h.tell('s_' + (b as HTMLElement).dataset.s, 200); } };
    show(); const hello = h.first && k === 0;
    await new Promise<void>(ok => {
      let busy = false, miss = 0; $('.big').onclick = track.onclick = async () => { if (busy) return; if (read) await slide(); await offer(); };
      cards.querySelectorAll('button').forEach(b => (b.onclick = async () => {
        if (busy) return; const s = b.dataset.s!;
        // the first tap only listens; the one that is raised with a tick is chosen by the second tap
        if (read && !b.classList.contains('picked')) { cards.querySelectorAll('.picked').forEach(x => x.classList.remove('picked')); b.classList.add('picked'); return void h.say('s_' + s); }
        busy = true;
        if (!miss) h.mark(s === right);
        if (s === right) { b.classList.add('yes'); h.sfx.right(); track.className = 'track joined'; b.innerHTML = `${s.toUpperCase()}<small>${s}</small>`; await h.say(...[...right].map(l => 'l_' + l), 's_' + right, 350); return ok(); }
        miss++; for (const i of [0, 1]) if (s[i] !== right[i]) h.slip(right[i]!, s[i]!);
        h.sfx.boing(); b.classList.add('no'); setTimeout(() => { b.classList.remove('no'); b.classList.add('dim'); track.classList.remove('hidden'); busy = false; }, 700);
        if (miss > 1) cards.querySelector(`[data-s="${right}"]`)?.classList.add('hint'); await h.tell('s_' + s, 150, 'v_oops'); await slide(); await offer();
      }));
      void (async () => { if (hello) await h.tell('v_slide', 200); if (read) await slide(); if (hello) await h.tell('v_slide_ask', 150); await offer(); })(); // a tap counts from the first moment on
    });
  }
  $('.stars').innerHTML = h.star(true).repeat(ROUNDS); await h.done();
}
