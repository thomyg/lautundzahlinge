// The birthday (2027-01-01): as many candles as years, lit one by one while counting, then blown out. The date comes from the parents' page.

/** On the day itself and for six days after it, for children who were not at the tablet that day. Null otherwise. */
export function birthdayNow(date: string | undefined, now: Date): { age: number; year: number } | null {
  const m = date?.match(/^(\d{4})-(\d\d)-(\d\d)$/); if (!m) return null;
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  for (const year of [now.getFullYear(), now.getFullYear() - 1]) { // the days after the 28th of December reach into the new year
    const days = (today - Date.UTC(year, +m[2]! - 1, +m[3]!)) / 864e5, age = year - +m[1]!;
    if (days >= 0 && days <= 6 && age >= 1 && age <= 12) return { age, year };
  }
  return null;
}
export const validDate = (d: unknown): d is string => typeof d === 'string' && /^20\d\d-\d\d-\d\d$/.test(d) && d <= new Date(Date.now() + 864e5).toISOString() && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);

export interface CakeHost {
  age: number; kid: string; name: string; guests: string;
  say(...keys: (string | number)[]): Promise<void>; tell(...keys: (string | number)[]): Promise<void>; wait(ms: number): Promise<void>;
  tone(f: number, at: number, length: number, kind: string, loud: number): void; sfx: Record<'right' | 'fly' | 'win', () => void>; confetti(n: number): void; done(): void;
}
const CAKE = '<svg viewBox="0 0 200 110"><ellipse cx="100" cy="98" rx="96" ry="11" fill="#fff" stroke="#23304a" stroke-width="4"/><path d="M18 40v48c0 7 164 7 164 0V40z" fill="#ffb7d2" stroke="#23304a" stroke-width="4"/><path d="M18 64c14 9 28-5 41 2s28 5 41 0 28 5 41 0 27 6 41-2" fill="none" stroke="#fff" stroke-width="7"/><path d="M18 40c0 22 13 22 15 10 3 16 20 16 22 0 4 14 20 14 23 0 3 18 21 18 24 0 3 14 20 14 23 0 3 16 20 16 23 0 3 14 19 14 20 0 3 11 14 11 14-10z" fill="#fff8e2" stroke="#23304a" stroke-width="4" stroke-linejoin="round"/><ellipse cx="100" cy="38" rx="82" ry="17" fill="#fff8e2" stroke="#23304a" stroke-width="4"/></svg>';
// "Happy Birthday", free since 2016 in Europe: pitch and beats
const SONG: [number, number][] = [[392, 0.75], [392, 0.25], [440, 1], [392, 1], [523, 1], [494, 2], [392, 0.75], [392, 0.25], [440, 1], [392, 1], [587, 1], [523, 2], [392, 0.75], [392, 0.25], [784, 1], [659, 1], [523, 1], [494, 1], [440, 2], [698, 0.75], [698, 0.25], [659, 1], [523, 1], [587, 1], [523, 2]];

export async function openCake(h: CakeHost) {
  const $ = (s: string) => document.querySelector<HTMLElement>('#cake ' + s)!, colors = ['#ff5a36', '#2f9bff', '#58c322', '#a24be0', '#ffd21f'];
  $('.party_').innerHTML = h.guests; ($('.kid_') as HTMLImageElement).src = h.kid; $('.next').hidden = true; $('.count').textContent = '';
  $('.tart').innerHTML = CAKE + `<div class="candles" style="--n:${h.age}">${Array.from({ length: h.age }, (_, i) => `<button aria-label="Kerze ${i + 1}" style="--c:${colors[i % 5]}"><i></i></button>`).join('')}</div>`;
  const candles = [...$('.candles').querySelectorAll('button')]; let lit = 0, out = 0, phase: 'light' | 'blow' | 'wait' = 'light', allLit = () => {}, allOut = () => {};
  const burning = new Promise<void>(ok => (allLit = ok)), dark = new Promise<void>(ok => (allOut = ok));
  const hint = () => { candles.forEach(b => b.classList.remove('hint')); candles.find(b => b.classList.contains('lit') === (phase === 'blow'))?.classList.add('hint'); };
  const touch = (b: HTMLButtonElement) => {
    if (phase === 'light' && !b.classList.contains('lit')) { b.classList.add('lit'); lit++; hint(); $('.count').textContent = String(lit); h.sfx.right(); if (lit < h.age) void h.say('l_' + lit); else { phase = 'wait'; allLit(); } }
    else if (phase === 'blow' && b.classList.contains('lit')) { b.classList.remove('lit'); b.classList.add('smoke'); out++; hint(); h.sfx.fly(); if (out === h.age) { phase = 'wait'; allOut(); } }
  };
  candles.forEach(b => (b.onclick = () => touch(b)));
  // wiping over the candles lights them or blows them out as well
  $('.tart').onpointermove = e => { if (!(e.buttons || e.pointerType === 'touch')) return; const b = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLButtonElement>('#cake .candles button'); if (b) touch(b); };
  hint(); void h.tell(400, 'w_' + h.name, 'v_bd_hello', 200, 'v_bd_light');
  await burning; void h.tell('l_' + h.age, 300, 'v_bd_blow'); await h.wait(500); phase = 'blow'; hint(); // at once: nobody waits for the end of a sentence; the half second is for a double tap
  await dark;
  h.sfx.win(); h.confetti(90); let at = 0; for (const [f, beats] of SONG) { h.tone(f, at, beats * 0.42, 'triangle', 0.13); at += beats * 0.46; }
  void (async () => { for (let i = 0; i < 6; i++) { await h.wait(1700); h.confetti(45); } })();
  void h.tell(at * 1000 + 300, 'v_bd_wish'); await h.wait(3500); $('.next').hidden = false; $('.next').onclick = () => h.done();
}
