// A puppy to look after (2027-01-01), for a child of about four: feeding, washing, fetching a ball, hide and seek, and to bed.
// Nothing to read, nothing to lose. It is never ill or sad, however long nobody came, and it ends by itself when it sleeps.
import { pile } from './numbers.ts';

export type Wish = { kind: 'food'; food: string; n: number; others: string[] } | { kind: 'wash' } | { kind: 'ball'; color: string; others: string[] } | { kind: 'hide'; at: number } | { kind: 'sleep' };
const FOOD = ['🍎', '🥕', '🍌', '🧀', '🍓'];
export const BALLS: Record<string, string> = { rot: '#f0382e', blau: '#2f86f0', gelb: '#ffd21f', gruen: '#4db62a' };
/** One visit: first hungry, then two or three things to do, last of all sleepy. The amounts grow slowly from two to five. */
export function visit(before: number, random = Math.random): Wish[] {
  const mixed = <T>(a: T[]) => a.map(x => [random(), x] as const).sort((a, b) => a[0] - b[0]).map(x => x[1]), top = Math.min(5, 3 + Math.floor(before / 3));
  const [food, ...others] = mixed(FOOD) as [string, ...string[]], [color, ...rest] = mixed(Object.keys(BALLS)) as [string, ...string[]];
  const play: Wish[] = [{ kind: 'ball', color, others: rest.slice(0, 2) }, { kind: 'hide', at: Math.floor(random() * 3) }];
  return [{ kind: 'food', food, n: 2 + Math.floor(random() * (top - 1)), others: others.slice(0, 2) }, ...mixed<Wish>([{ kind: 'wash' }, ...play]), { kind: 'sleep' }];
}

export interface PupHost {
  on(): boolean; src(name: string): string; visits: number;
  say(...keys: (string | number)[]): Promise<void>; tell(...keys: (string | number)[]): Promise<void>; wait(ms: number): Promise<void>;
  sfx: Record<'right' | 'boing' | 'fly' | 'win', () => void>; tone(f: number, at: number, length: number, kind: string, loud: number): void; confetti(n: number): void; came(): void; done(): void;
}
const SPOTS = [[30, 30], [62, 24], [44, 52], [26, 66], [66, 62], [50, 80]] as const;
const ball = (c: string) => `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="${BALLS[c]}" stroke="#23304a" stroke-width="2.6"/><path d="M5 14c9 5 21 5 30 0M5 26c9-5 21-5 30 0" fill="none" stroke="#fff" stroke-width="2.6"/></svg>`;

export async function openPup(h: PupHost) {
  const $ = (s: string) => document.querySelector<HTMLElement>('#pup ' + s)!, dog = $('.dog'), face = $('.dog img') as HTMLImageElement, bubble = $('.bubble'), tray = $('.things');
  const pose = (p: 'idle' | 'eat' | 'happy' | 'sleep') => (face.src = h.src('pup_' + p));
  // every visit leaves a flower on the meadow; none ever fades
  const grow = (n: number) => ($('.meadow').innerHTML = Array.from({ length: Math.min(24, n) }, (_, i) => `<i ${i === n - 1 && n > h.visits ? 'class="new2" ' : ''}style="left:${(i * 37 + 20) % 90 + 2}%;bottom:${(i * 7 + 9) % 17 + 2}%">${'🌷🌼🌻🌸'.match(/./gu)![i % 4]}</i>`).join('')); grow(h.visits);
  dog.querySelectorAll('.dirt').forEach(d => d.remove()); dog.onpointermove = null; document.querySelectorAll('#pup .foam, #pup .bite2').forEach(x => x.remove()); // from a visit that was broken off
  $('.scene2').className = 'scene2'; dog.style.cssText = ''; dog.onclick = null; bubble.innerHTML = tray.innerHTML = ''; bubble.hidden = true; $('.end2').hidden = true; pose('idle');
  let ask: () => void = () => {}, calls = 0; const quiet = (line: () => void) => { ask = line; calls++; const me = calls; $('.big').onclick = line; line(); void (async () => { for (;;) { await h.wait(12_000); if (me !== calls) return; ask(); } })(); }; // whoever hesitates hears it again
  const joy = async (...line: (string | number)[]) => { calls++; bubble.hidden = true; tray.innerHTML = ''; pose('happy'); h.sfx.right(); h.confetti(18); await h.say(150, ...line, 300); pose('idle'); await h.wait(250); };
  $('.big').onclick = () => void h.say('v_pt_hello'); await h.tell(300, 'v_pt_hello', 200);

  for (const w of visit(h.visits)) {
    if (w.kind === 'food') {
      bubble.hidden = false; const wish = (n: number) => pile(n, w.food, n > 3 ? { box: [Math.ceil(n / 2), 2] } : {}); bubble.innerHTML = wish(w.n); let eaten = 0; pose('eat');
      tray.innerHTML = [w.food, ...w.others].sort(() => Math.random() - 0.5).map(f => `<button data-f="${f}">${f}</button>`).join('');
      quiet(() => void h.say('v_pt_hungry', 150, 'l_' + Math.max(1, w.n - eaten)));
      await new Promise<void>(ok => { let last = 0; tray.querySelectorAll('button').forEach(b => (b.onclick = () => {
        if (eaten >= w.n || Date.now() - last < 350) return; last = Date.now();
        if (b.dataset.f !== w.food) { h.sfx.boing(); dog.animate([{ rotate: '0deg' }, { rotate: '-6deg' }, { rotate: '6deg' }, { rotate: '0deg' }], 380); return void h.say('v_pt_no'); }
        eaten++; const a = b.getBoundingClientRect(), z = dog.getBoundingClientRect(), fly = Object.assign(document.createElement('div'), { className: 'bite2', textContent: w.food }); $('.scene2').append(fly);
        fly.animate([{ transform: `translate(${a.left}px,${a.top}px)` }, { transform: `translate(${z.left + z.width * 0.42}px,${z.top + z.height * 0.38}px) scale(.5)` }], { duration: 420, easing: 'ease-in' }).onfinish = () => { fly.remove(); dog.animate([{ scale: '1' }, { scale: '1.05 .95' }, { scale: '1' }], 220); };
        bubble.innerHTML = eaten < w.n ? wish(w.n - eaten) : ''; void h.say('l_' + eaten).then(() => eaten === w.n && ok());
      })); });
      await joy('v_pt_full');
    } else if (w.kind === 'wash') {
      const dirt = SPOTS.map(([x, y]) => Object.assign(document.createElement('button'), { className: 'dirt', ariaLabel: 'Fleck', style: `left:${x}%;top:${y}%` })); dog.append(...dirt); bubble.hidden = false; bubble.textContent = '🛁'; quiet(() => void h.say('v_pt_dirty'));
      await new Promise<void>(ok => {
        const rub = (d: HTMLElement) => { const n = Number(d.dataset.n ?? 0) + 1; d.dataset.n = String(n); if (n === 1) h.tone(500 + Math.random() * 400, 0, 0.06, 'sine', 0.08); d.style.opacity = String(1 - n / 4); if (n >= 4) { d.remove(); h.tone(1100, 0, 0.12, 'sine', 0.12); if (!dog.querySelector('.dirt')) { dog.onpointermove = null; ok(); } } };
        dog.onpointermove = e => { if (!(e.buttons || e.pointerType === 'touch')) return; const d = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('#pup .dirt'); if (!d) return; foam(e.clientX, e.clientY); rub(d); };
        dirt.forEach(d => { d.onclick = e => { foam(e.clientX, e.clientY); rub(d); rub(d); }; });
        function foam(x: number, y: number) { const f = Object.assign(document.createElement('div'), { className: 'foam' }); f.style.cssText = `left:${x}px;top:${y}px`; $('.scene2').append(f); f.animate([{ opacity: 1, scale: '.4' }, { opacity: 0, scale: '1.5', translate: '0 -40px' }], 700).onfinish = () => f.remove(); }
      });
      await joy('v_pt_clean');
    } else if (w.kind === 'ball') {
      bubble.hidden = false; bubble.innerHTML = ball(w.color); tray.innerHTML = [w.color, ...w.others].sort(() => Math.random() - 0.5).map(c => `<button data-c="${c}" aria-label="Ball">${ball(c)}</button>`).join(''); quiet(() => void h.say('v_pt_' + w.color));
      await new Promise<void>(ok => { let done = false; tray.querySelectorAll('button').forEach(b => (b.onclick = () => { if (done) return; if (b.dataset.c !== w.color) { h.sfx.boing(); b.classList.add('wob'); setTimeout(() => b.classList.remove('wob'), 500); return ask(); }
        done = true; h.sfx.fly(); pose('happy'); const a = b.getBoundingClientRect(), z = dog.getBoundingClientRect(); b.animate([{ transform: 'none' }, { transform: `translate(${(z.left - a.left) / 2}px,${z.top - a.top - 90}px) rotate(300deg)`, offset: 0.5 }, { transform: `translate(${z.left + z.width / 2 - a.left - a.width / 2}px,${z.top + z.height / 2 - a.top}px) rotate(600deg) scale(.7)` }], { duration: 900, easing: 'ease-in-out' }).onfinish = () => ok(); })); });
      await joy('v_pt_thanks');
    } else if (w.kind === 'hide') {
      calls++; $('.scene2').classList.add('hiding'); await h.say('v_pt_hide', 900); h.sfx.fly();
      tray.innerHTML = [0, 1, 2].map(i => `<button class="busch" data-i="${i}" aria-label="Busch">${i === w.at ? `<img class="ears" src="${h.src('pup_idle')}" alt="">` : ''}<img src="${h.src('bush')}" alt=""></button>`).join(''); quiet(() => void h.say('v_pt_where'));
      await new Promise<void>(ok => { let done = false; tray.querySelectorAll('button').forEach(b => (b.onclick = () => { if (done) return; if (Number(b.dataset.i) !== w.at) { h.sfx.boing(); b.classList.add('wob'); setTimeout(() => b.classList.remove('wob'), 500); return; } done = true; b.classList.add('found2'); setTimeout(ok, 700); })); });
      $('.scene2').classList.remove('hiding'); await joy('v_pt_found');
    } else {
      $('.scene2').classList.add('night2'); quiet(() => void h.say('v_pt_tired')); let strokes = 0; const stars = () => (bubble.textContent = '💤'); bubble.hidden = false; bubble.textContent = '🖐️';
      await new Promise<void>(ok => { const stroke = () => { strokes++; stars(); h.tone(330 - strokes * 30, 0, 0.5, 'sine', 0.1); dog.animate([{ scale: '1' }, { scale: '1.03 .97' }, { scale: '1' }], 500); if (strokes === 3) { dog.onclick = null; ok(); } }; dog.onclick = stroke; });
      calls++; pose('sleep'); h.came(); grow(h.visits + 1); [392, 330, 294, 262].forEach((f, i) => h.tone(f, i * 0.5, 0.7, 'sine', 0.1)); await h.say(600, 'v_pt_night'); $('.end2').hidden = false; $('.end2').onclick = () => h.done();
    }
  }
}
