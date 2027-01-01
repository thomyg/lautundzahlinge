// An adventure for two at one tablet (2027-01-01). Each child has a side of the screen and something the other one needs:
// the one who reads says what is wanted, the other finds the picture; then the other counts and the first taps the number.
// Nobody wins against anybody. What they do here is not marked as known: they are meant to help each other.
import { pile } from './numbers.ts';
import { isMute, label, soundAt, sounds } from './words.ts';

export interface Player { id: string; name: string; word: string; picture: string; birthday?: string; letters: number; reads: string[]; counts: number }
/** The older one reads; without both birthdays the one who knows more letters. */
export function roles([a, b]: [Player, Player]): [Player, Player] {
  const older = a.birthday && b.birthday ? a.birthday <= b.birthday : a.letters >= b.letters; return older ? [a, b] : [b, a];
}
export type Station = { kind: 'find'; word: string; read: boolean; cards: string[] } | { kind: 'count'; n: number; cards: number[] };
/** Four stations, finding and counting in turn. Who cannot read three words yet hears the word and passes it on. */
export function stationsFor(big: Pick<Player, 'reads'>, small: Pick<Player, 'counts'>, heard: string[], random = Math.random): Station[] {
  const mixed = <T>(a: T[]) => a.map(x => [random(), x] as const).sort((a, b) => a[0] - b[0]).map(x => x[1]), read = big.reads.length >= 3, top = Math.max(3, Math.min(10, small.counts));
  const wanted = mixed(read ? big.reads : heard).slice(0, 2), ns = mixed(Array.from({ length: top - 1 }, (_, i) => i + 2)).slice(0, 2);
  const find = (word: string): Station => ({ kind: 'find', word, read, cards: mixed([word, ...mixed(heard.filter(w => w !== word)).slice(0, 3)]) });
  const count = (n: number): Station => { const low = Math.max(1, Math.min(top - 2, n - Math.floor(random() * 3))); return { kind: 'count', n, cards: [low, low + 1, low + 2] }; };
  return [find(wanted[0]!), count(ns[0]!), find(wanted[1]!), count(ns[1]!)];
}

export interface DuoHost {
  on(): boolean; src(name: string): string; star(on: boolean): string; pic(w: string): string; all: Player[]; me: string; heard: string[];
  say(...keys: (string | number)[]): Promise<void>; tell(...keys: (string | number)[]): Promise<void>; wait(ms: number): Promise<void>;
  sfx: Record<'right' | 'boing' | 'gate' | 'win', () => void>; confetti(n: number): void; reward(ids: string[]): Promise<void>; done(): void;
}
const HAND = '<svg viewBox="0 0 64 72"><path d="M20 40V14a5 5 0 0 1 10 0v18V8a5 5 0 0 1 10 0v24V13a5 5 0 0 1 10 0v23V22a5 5 0 0 1 9 0v24c0 14-9 22-22 22-10 0-15-5-20-13L6 42c-3-6 4-10 8-6z" fill="#ffe0c2" stroke="#23304a" stroke-width="3.5" stroke-linejoin="round"/></svg>';
const GO = '<svg viewBox="0 0 20 24"><path d="M2 2l16 10L2 22z" fill="#23304a"/></svg>', EAR = '<span>👂</span>';
/** What stands in the way, before and after. */
const PLACES: [string, string][] = [['octo', 'octo_joy'], ['gate', 'gateopen'], ['giant', 'giant_joy'], ['chest', 'chestopen']];
/** How long a hand counts after it was lifted: a mouse is only one hand, fingers only slip for a moment. */
const LATCH = { mouse: 1500, touch: 250 };

export async function openDuo(h: DuoHost) {
  const $ = (s: string) => document.querySelector<HTMLElement>('#duo ' + s)!, board = $('.board2'), bar = (k: number) => ($('.stars').innerHTML = PLACES.map((_, i) => h.star(i < k)).join(''));

  // ---- who plays
  let two = [h.all.find(p => p.id === h.me)!, h.all.find(p => p.id !== h.me)!];
  await new Promise<void>(ok => {
    $('.stars').hidden = true; board.className = 'board2 who';
    const show = () => {
      board.innerHTML = `<div class="crew" style="--k:${h.all.length}">${h.all.map(p => `<button data-p="${p.id}" class="${two.includes(p) ? 'in' : ''}" aria-pressed="${two.includes(p)}"><img src="${p.picture}" alt=""><b></b></button>`).join('')}</div><button class="go2" aria-label="Los geht's">${GO}</button>`;
      board.querySelectorAll<HTMLButtonElement>('.crew button').forEach((b, i) => { b.querySelector('b')!.textContent = h.all[i]!.name; b.onclick = () => { const p = h.all[i]!; if (!two.includes(p)) two = [two[1]!, p]; h.sfx.right(); show(); void h.say('w_' + p.word); }; });
      $('.go2').onclick = () => ok();
    };
    show(); $('.big').onclick = () => void h.say('v_du_who'); void h.say('v_du_who');
  });
  const [big, small] = roles(two as [Player, Player]), stations = stationsFor(big, small, h.heard); $('.stars').hidden = false;

  // ---- four stations
  for (const [k, s] of stations.entries()) {
    bar(k); board.className = 'board2 play'; const find = s.kind === 'find';
    board.innerHTML = `<div class="side2 one"><img class="kid2" src="${big.picture}" alt=""><div class="part"></div></div><img class="way2" src="${h.src(PLACES[k]![0])}" alt=""><div class="side2 two"><img class="kid2" src="${small.picture}" alt=""><div class="part"></div></div>`;
    const one = $('.one .part'), other = $('.two .part'), turn = (whose: 'one' | 'two' | 'both') => { $('.one')?.classList.toggle('turn', whose !== 'two'); $('.two')?.classList.toggle('turn', whose !== 'one'); };
    const spell = () => { if (s.kind !== 'find') return []; const c = sounds(s.word); return s.read ? [...c].flatMap((_, j) => (isMute(c, j) ? [] : [soundAt(c, j)])) : ['w_' + s.word]; };
    let intro: (string | number)[];
    if (s.kind === 'find') {
      const c = sounds(s.word); one.innerHTML = `<button class="paper2" aria-label="Hilfe beim Lesen">${s.read ? [...c].map((l, j) => `<i class="${isMute(c, j) ? 'mute' : ''}">${label(l, j > 0)}</i>`).join('') : EAR}</button>`;
      other.innerHTML = `<div class="four">${s.cards.map(w => `<button data-x="${w}">${h.pic(w)}</button>`).join('')}</div>`; intro = ['w_' + big.word, s.read ? 'v_du_read' : 'v_du_hear', 250, 'w_' + small.word, 'v_du_find'];
    } else {
      other.innerHTML = `<div class="heap">${pile(s.n, '🍎')}</div>`; one.innerHTML = `<div class="three">${s.cards.map(n => `<button data-x="${n}">${n}</button>`).join('')}</div>`; intro = ['w_' + small.word, 'v_du_count', 250, 'w_' + big.word, 'v_du_tell'];
    }
    turn(find ? 'one' : 'two'); const ask = () => h.say(...intro); $('.big').onclick = () => void ask();
    void h.tell(...(k ? [] : ['v_du_start', 300]), ...intro).then(() => turn('both')); board.onpointerdown = () => turn('both'); // who taps on through the explaining does not leave the other side pale
    if (find) $('.paper2').onclick = () => void h.say(...spell());
    await new Promise<void>(ok => {
      let miss = 0, busy = false; const right = s.kind === 'find' ? s.word : String(s.n);
      board.querySelectorAll<HTMLButtonElement>('[data-x]').forEach(b => (b.onclick = async () => {
        if (busy) return; busy = true;
        if (b.dataset.x === right) { b.classList.add('yes2'); h.sfx.right(); await h.say(find ? 'w_' + right : 'l_' + right, 250); return ok(); }
        miss++; h.sfx.boing(); b.classList.add('no2'); setTimeout(() => { b.classList.remove('no2'); b.classList.add('dim2'); busy = false; }, 600); if (miss > 1) $(`[data-x="${right}"]`).classList.add('hint2_');
        // the wrong one is named, so that the two can talk it over; then the word or the number is heard once more
        await h.tell((find ? 'w_' : 'l_') + b.dataset.x, 200, 'v_du_again'); if (find && miss > 1) await h.say('w_' + right);
      }));
    });
    // ---- both hands at once
    board.classList.add('hands'); turn('both'); one.innerHTML = `<button class="palm" aria-label="Hand">${HAND}</button>`; other.innerHTML = one.innerHTML; $('.big').onclick = () => void h.say('v_du_hands'); void h.say('v_du_hands');
    await new Promise<void>(ok => {
      const held = [false, false], until = [0, 0]; let over = false, touched = 0; const palms = board.querySelectorAll<HTMLButtonElement>('.palm');
      const look = () => { if (over) return; const now = Date.now(), down = held.map((x, i) => x || until[i]! > now); palms.forEach((p, i) => p.classList.toggle('down', down[i]!)); if (down[0] && down[1]) { over = true; ok(); } };
      palms.forEach((p, i) => { let finger = -1; const lift = (e: PointerEvent) => { if (!held[i] || e.pointerId !== finger) return; const ms = e.pointerType === 'mouse' ? LATCH.mouse : LATCH.touch; held[i] = false; until[i] = Date.now() + ms; setTimeout(look, ms + 20); };
        p.onpointerdown = e => { e.preventDefault(); finger = e.pointerId; held[i] = true; touched = Date.now(); look(); }; p.onpointerup = p.onpointercancel = p.onpointerleave = lift;
        p.onclick = () => { if (Date.now() - touched > 3000) { until[i] = Date.now() + LATCH.mouse; look(); setTimeout(look, LATCH.mouse + 20); } }; }); // from a keyboard or a screen reader
    });
    bar(k + 1); h.sfx.gate(); h.confetti(35); const way = $('.way2') as HTMLImageElement; way.src = h.src(PLACES[k]![1]); way.classList.add('free'); await h.say(200, k % 2 ? 'v_great' : 'v_super'); await h.wait(900);
  }
  await h.reward([big.id, small.id]).catch(e => console.warn(e)); if (!h.on()) return; h.sfx.win(); h.confetti(90); board.className = 'board2 over'; $('.big').onclick = () => void h.say('v_du_end');
  board.innerHTML = `<div class="crew"><div class="in"><img src="${big.picture}" alt=""></div><img class="prize" src="${h.src('chestopen')}" alt=""><div class="in"><img src="${small.picture}" alt=""></div></div><button class="go2" aria-label="Fertig">${GO}</button>`;
  $('.go2').onclick = () => h.done(); await h.say(300, 'v_du_end');
}
