// The third mode (2026-12-31): a counting frame. Ten beads on a rod, five and five in two colours, pushed to the left to count.
// The tasks are plain functions so that they can be tested; the frame itself starts at `openAbacus`.
import { crossesTen, skillOf, type NumberSetting } from './numbers.ts';

export interface Stage { id: number; kind: 'show' | 'sum' | 'fill'; from: number; top: number; step: 1 | 10; op?: '+' | '−' | '±'; cross?: boolean; mixed?: boolean }
/** All stages in order. Ids are stored in the saves, so they never change their meaning. */
const STAGES: Stage[] = [
  { id: 1, kind: 'show', from: 1, top: 5, step: 1 },
  { id: 2, kind: 'show', from: 4, top: 10, step: 1 },
  { id: 3, kind: 'sum', from: 2, top: 10, step: 1, op: '+' },
  { id: 4, kind: 'sum', from: 1, top: 10, step: 1, op: '−' },
  { id: 5, kind: 'show', from: 11, top: 20, step: 1 },
  { id: 6, kind: 'fill', from: 1, top: 20, step: 1 }, // how many to the full rod: the key to stepping over the ten
  { id: 7, kind: 'sum', from: 11, top: 20, step: 1, op: '+', cross: true },
  { id: 8, kind: 'sum', from: 11, top: 20, step: 1, op: '−', cross: true },
  { id: 9, kind: 'show', from: 10, top: 100, step: 10 },
  { id: 10, kind: 'show', from: 21, top: 100, step: 1 },
  { id: 11, kind: 'sum', from: 10, top: 100, step: 10, op: '±' },
  { id: 12, kind: 'sum', from: 21, top: 100, step: 1, op: '±', mixed: true }, // 34 + 5, 47 + 10
  { id: 13, kind: 'sum', from: 21, top: 100, step: 1, op: '±', cross: true }, // 38 + 5, 43 − 7
];
export function stagesFor(set: NumberSetting): Stage[] {
  return STAGES.filter(s => (set.minus || s.op !== '−') && (set.max >= 10 || [1, 3, 4].includes(s.id)) && (s.top <= 10 || s.top <= set.abacus))
    .map(s => ({ ...s, top: s.top <= 10 ? Math.min(s.top, set.max) : s.top, ...(s.op === '±' && !set.minus ? { op: '+' as const } : {}) }));
}
export const rodsFor = (top: number) => (top <= 10 ? 1 : top <= 20 ? 2 : 10);

export interface FrameTask { kind: 'show' | 'read' | 'sum' | 'fill'; a: number; op: '' | '+' | '−'; b: number; result: number }
const between = (from: number, to: number, step: number, random: () => number) => from + step * Math.floor(random() * (Math.floor((to - from) / step) + 1));
export function frameTask(s: Stage, round: number, last: number, random = Math.random): FrameTask {
  for (let tries = 0; ; tries++) {
    let t: FrameTask;
    if (s.kind === 'show') { const n = between(s.from, s.top, s.step, random); t = { kind: round % 2 ? 'read' : 'show', a: n, op: '', b: 0, result: n }; }
    else if (s.kind === 'fill') { const ten = random() < 0.5 ? 10 : 20, a = ten - between(1, 9, 1, random); t = { kind: 'fill', a, op: '+', b: ten - a, result: ten }; }
    else if (s.cross) { // always over the ten
      const small = between(2, 9, 1, random), tens = s.top > 20 ? 10 * between(1, 8, 1, random) : 0, sum = tens + between(11, small + 9, 1, random), plus = s.op === '±' ? random() < 0.5 : s.op === '+'; t = plus ? { kind: 'sum', a: sum - small, op: '+', b: small, result: sum } : { kind: 'sum', a: sum, op: '−', b: small, result: sum - small };
      if (!crossesTen(t)) { tries--; continue; }
    } else if (s.mixed) {
      const a = between(21, 89, 1, random), op = s.op === '±' && random() < 0.5 ? '−' : '+', b = random() < 0.5 ? 10 * between(1, op === '+' ? 9 - Math.floor(a / 10) : Math.floor(a / 10) - 1, 1, random) : op === '+' ? between(1, 9 - (a % 10), 1, random) : between(1, a % 10, 1, random);
      if (b < 1 || (b < 10 && (op === '+' ? (a % 10) + b > 9 : b > a % 10))) { tries--; continue; } t = { kind: 'sum', a, op, b, result: op === '+' ? a + b : a - b };
    } else {
      const op = s.op === '±' ? (random() < 0.5 ? '+' : '−') : s.op!, whole = between(2 * s.step, s.top, s.step, random), part = between(s.step, whole - s.step, s.step, random);
      t = op === '+' ? { kind: 'sum', a: whole - part, op, b: part, result: whole } : { kind: 'sum', a: whole, op, b: part, result: whole - part };
    }
    if (t.result !== last || tries > 8) return t;
  }
}
/** Two wrong answers a child might really give: one off, a ten off, or the digits the wrong way round (47 and 74). */
export function wrongAnswers(n: number, top: number, step: number, random = Math.random): number[] {
  const swapped = n > 20 && n < 100 && n % 10 && n % 11 ? Number([...String(n)].reverse().join('')) : null;
  const near = [n - step, n + step, ...(n > 20 && step === 1 ? [n - 10, n + 10] : []), n - 2 * step, n + 2 * step].filter(x => x >= (step === 10 ? 10 : 0) && x <= Math.max(top, n));
  const first = swapped && swapped <= top ? [swapped] : [], rest = near.slice(0, 2).sort(() => random() - 0.5);
  return [...new Set([...first, ...rest, ...near])].filter(x => x !== n).slice(0, 2);
}
/** How the beads lie for a number: full rods first. */
export const layout = (n: number, rods: number) => Array.from({ length: rods }, (_, r) => Math.max(0, Math.min(10, n - r * 10)));

// ---- the frame on the screen
const MOTIFS = ['mush', 'shell', 'pumpkin', 'heart', 'egg', 'crystal', 'moon', 'lolli', 'coin', 'rocket', 'jflower', 'snowman', 'palm'];
export interface Host {
  set: NumberSetting; done: number;
  src(name: string): string; star(on: boolean): string;
  say(...keys: (string | number)[]): Promise<void>; tell(...keys: (string | number)[]): Promise<void>; wait(ms: number): Promise<void>; on(): boolean;
  sfx: Record<'right' | 'boing' | 'win' | 'tick', () => void>; click(): void; confetti(n: number): void;
  mark(skill: string, ok: boolean): void; finished(stage: number): void; rest(fresh: boolean): void; pending(stage: number, t?: FrameTask[]): FrameTask[]; skip(): void; coins(): number; served(n: number): void; back(f: () => void): void; leave(): void;
}
const ROUND = 5;
export async function openAbacus(h: Host) {
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>('#abacus ' + s)!, stages = stagesFor(h.set);
  let counts: number[] = [], locked = true, run = 0, touched = Date.now(), moved: (() => void) | null = null, repeat: (() => void) | null = null, done = h.done;
  const total = () => counts.reduce((a, b) => a + b, 0), monster = (n: number) => [...(n === 10 ? ['10'] : String(n))].map(d => `<img src="${h.src(d)}" alt="">`).join('');

  // ---- beads: one touch moves the bead and everything between it and its side, as on a real frame
  const frame = $('.frame');
  function place() { counts.forEach((c, r) => [...frame.children[r]!.children].forEach((b, j) => { (b as HTMLElement).style.left = `${((j < c ? j : j + 2.6) / 12.6) * 100}%`; b.classList.toggle('in', j < c); })); }
  function build(rods: number, n = 0) {
    counts = layout(n, rods); frame.className = 'frame r' + rods;
    frame.innerHTML = counts.map((_, r) => `<div class="rod">${Array.from({ length: 10 }, (_, j) => `<i class="bead${j > 4 ? ' two' : ''}"><img src="${h.src(MOTIFS[rods === 1 ? run % 10 : r]!)}" alt="" draggable="false"></i>`).join('')}</div>`).join(''); place();
    [...frame.children].forEach((rod, r) => {
      const el = rod as HTMLElement; let from: { j: number; x: number } | null = null;
      const set = (c: number) => { from = null; if (c === counts[r]) return; counts[r] = c; touched = Date.now(); h.click(); place(); frame.querySelectorAll('.show').forEach(e => e.classList.remove('show')); moved?.(); };
      el.onpointerdown = e => { if (locked) { el.animate([{ transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], 160); return; } // felt, but not now
        el.setPointerCapture(e.pointerId); const mid = (b: Element) => { const q = b.getBoundingClientRect(); return Math.abs(q.left + q.width / 2 - e.clientX); }; const beads = [...el.children]; from = { j: beads.indexOf(beads.reduce((a, b) => (mid(b) < mid(a) ? b : a))), x: e.clientX }; el.classList.add('held'); };
      const beads = () => [...el.children] as HTMLElement[], along = (d: number) => { // the bead under the finger takes its neighbours along
        if (!from) return; const c = counts[r]!, out = from.j >= c, room = (el.clientWidth / 12.6) * 2.6, x = Math.max(out ? -room : 0, Math.min(out ? 0 : room, d));
        beads().forEach((b, j) => { b.style.transition = 'none'; b.style.marginLeft = (out ? j >= c && j <= from!.j : j < c && j >= from!.j) ? `${x}px` : ''; }); };
      const drop = () => { el.classList.remove('held'); beads().forEach(b => { b.style.transition = ''; b.style.marginLeft = ''; }); };
      el.onpointermove = e => { if (from && !locked) along(e.clientX - from.x); };
      el.onpointerup = e => { if (!from) return; const d = e.clientX - from.x, out = from.j >= counts[r]!, j = from.j; drop(); from = null; if (locked) return;
        if (Math.abs(d) < 8 || (out ? d < -12 : d > 12)) set(out ? j + 1 : j); }; // a tap or a push the right way; a push the wrong way does nothing
      el.onpointercancel = () => { drop(); from = null; };
    });
  }
  /** Resolves once the beads rest at the target. What was pushed is counted aloud, from `base` on. */
  function reach(target: number, base: number, ask: () => Promise<void>) {
    return new Promise<boolean>(ok => {
      let timer = 0, nudges = 0, clean = true; const me = run; locked = false; touched = Date.now(); repeat = () => { touched = Date.now(); void ask(); };
      const watch = setInterval(() => {
        if (!h.on() || me !== run) return clearInterval(watch);
        if (Date.now() - touched < 9000) return; touched = Date.now(); if (++nudges > 1) { showWay(target); clean = false; } void ask();
      }, 1000);
      moved = () => { clearTimeout(timer); timer = window.setTimeout(async () => {
        const n = total(); await h.say('l_' + Math.abs(n - base)); if (me !== run || n !== total()) return;
        if (n === target) { clearInterval(watch); locked = true; moved = null; repeat = null; h.sfx.right(); await h.wait(500); ok(clean); }
        else if (target > base ? n > target : n < target) { clean = false; await h.say(150, 'v_ab_much'); }
      }, 380); };
    });
  }
  /** The beads that still have to move light up. */
  function showWay(target: number) {
    // whatever order the child chose: more to push fills the rods from the top, more to take away starts at the bottom
    let left = Math.abs(target - total()); const add = target > total(), order = counts.map((c, r) => [c, r] as const); if (!add) order.reverse();
    for (const [c, r] of order) { const n = Math.min(left, add ? 10 - c : c); left -= n; [...frame.children[r]!.children].forEach((b, j) => b.classList.toggle('show', add ? j >= c && j < c + n : j < c && j >= c - n)); }
  }
  let counting = 0; // a tap on an answer stops the counting, which takes nine seconds for a hundred
  async function countAloud() {
    let n = 0; const me = ++counting, off = () => me !== counting;
    for (const [r, c] of counts.entries()) {
      const beads = [...frame.children[r]!.children].slice(0, c);
      if (c === 10 && counts.length > 1) { beads.forEach(b => b.classList.add('show')); await h.say('l_' + (n += 10)); if (off()) return; }
      else for (const b of beads) { b.classList.add('show'); await h.say('l_' + ++n); if (off()) return; }
    }
    await h.wait(400); if (!off()) unmark();
  }
  const unmark = () => frame.querySelectorAll('.show').forEach(b => b.classList.remove('show'));
  function choose(right: number, s: Pick<Stage, 'top' | 'step'>, skill: string, ask: () => Promise<void>, once = false) {
    return new Promise<boolean>(ok => {
      const tray = $('.answers'), me = run; let busy = false, miss = 0; repeat = () => { if (!busy) void ask(); };
      const all = [right, ...wrongAnswers(right, s.top, s.step)].sort(() => Math.random() - 0.5);
      tray.innerHTML = all.map(n => `<button data-n="${n}" aria-label="${n}"><span>${monster(n)}</span><b>${n}</b></button>`).join('');
      tray.querySelectorAll('button').forEach(b => (b.onclick = async () => {
        if (busy) return; busy = true; counting++; unmark(); const n = Number(b.dataset.n);
        if (n === right) { if (!miss && skill) h.mark(skill, true); b.classList.add('yes'); repeat = null; h.sfx.right(); await h.say('l_' + n, 200); if (me === run) { tray.innerHTML = ''; ok(!miss); } return; }
        if (!miss++ && skill) h.mark(skill, false); if (once) { b.classList.add('no'); h.sfx.boing(); repeat = null; await h.say('l_' + n, 200); if (me === run) { tray.innerHTML = ''; ok(false); } return; } h.sfx.boing(); b.classList.add('no'); setTimeout(() => { b.classList.remove('no'); b.classList.add('dim'); busy = false; }, 700); if (miss > 1) tray.querySelector(`[data-n="${right}"]`)?.classList.add('hint');
        await h.tell('l_' + n, 150, 'v_again'); if (me === run) await countAloud();
      }));
    });
  }

  // Praise and feeding are nice, but nobody has to wait for them: a tap on the frame or the guests goes on.
  let cheering = false, hurry = false;
  let fed = 0; // after the first few times the feeding goes faster by itself
  const praise = async (what: () => Promise<unknown>) => { cheering = true; hurry = false; fed++; await what(); cheering = false; };
  const soft = async (...k: (string | number)[]) => { if (!hurry) await h.say(...k); }, pause = async (ms: number) => { for (let t = 0; t < ms && !hurry; t += 50) await h.wait(50); };
  document.querySelector('#abacus')!.addEventListener('pointerdown', () => { if (cheering && !hurry) { hurry = true; h.skip(); } });

  // ---- the story: what was pushed is eaten, a second guest comes with plus, the raven nibbles with minus
  const guests = () => $('.task').querySelectorAll<HTMLElement>('.guest');
  function guest(n: number, picture?: string) { const g = document.createElement('div'); g.className = 'guest'; g.innerHTML = picture ? `<img src="${h.src(picture)}" alt="">` : monster(n); return g; }
  async function eat(n: number) {
    const mouth = guests()[0]; if (!mouth) return; const to = mouth.getBoundingClientRect(), beads = [...frame.querySelectorAll('.bead.in img')].slice(0, 12); h.served(n);
    beads.forEach((b, i) => { const at = b.getBoundingClientRect(), f = b.cloneNode() as HTMLElement; f.className = 'bite'; f.style.cssText = `left:${at.left}px;top:${at.top}px;width:${at.width}px;height:${at.height}px`; document.body.append(f);
      f.animate([{ transform: 'none' }, { transform: `translate(${to.left + to.width / 2 - at.left - at.width / 2}px,${to.top + to.height * 0.35 - at.top - at.height / 2}px) scale(.5)` }], { duration: 420, delay: i * (fed > 2 ? 35 : 70), easing: 'ease-in', fill: 'both' }).onfinish = () => { f.remove(); h.click(); }; });
    counts = counts.map(() => 0); await pause(200); place(); await pause(fed > 2 ? 150 + beads.length * 35 : 300 + beads.length * 70); mouth.classList.add('happy');
  }
  async function purse(from: number, to: number) {
    const e = $('.purse'); e.hidden = false; for (let c = from; c <= to; c++) { e.innerHTML = `<img src="${h.src('coin')}" alt="">${c}`; if (c > from) h.sfx.right(); await h.wait(260); } await h.wait(1500); e.hidden = true;
  }

  // ---- stages
  // the guests stay seated when the line is written anew: until 2026-12-31 they vanished here and nobody ate
  const row = (parts: (string | number)[]) => { const seated = [...guests()]; $('.task').innerHTML = parts.map(x => `<span class="${/^[+−=]$/.test(String(x)) ? 'op' : ''}">${x}</span>`).join(''); if (seated[0]) $('.task').prepend(seated[0]); if (seated[1]) $('.task').append(seated[1]); };
  const stars = (n: number) => ($('.stars').innerHTML = Array.from({ length: ROUND }, (_, i) => h.star(i < n)).join(''));
  const open = (i: number) => i === 0 || stages[i - 1]!.id <= done;
  function menu(now: number) {
    $('.stages').innerHTML = `<button data-i="-1" aria-label="Frei schieben" class="${now < 0 ? 'on' : ''}">✋</button>` + stages.map((s, i) => `<button data-i="${i}" aria-label="Stufe ${i + 1}" class="${i === now ? 'on' : ''}" ${open(i) ? '' : 'disabled'}>${s.id <= done ? `<img src="${h.src(MOTIFS[i]!)}" alt="">` : i + 1}</button>`).join('');
    $('.stages .on')?.scrollIntoView({ inline: 'center', block: 'nearest' }); $('.stages').querySelectorAll('button').forEach(b => (b.onclick = () => { const i = Number(b.dataset.i); void (i < 0 ? free() : play(i)); }));
  }
  function begin(i: number) { run++; counting++; locked = true; moved = null; repeat = null; $('.answers').innerHTML = ''; $('.task').innerHTML = ''; menu(i); return run; }
  async function free() {
    const me = begin(-1), top = h.set.max === 5 ? 10 : h.set.abacus; $('.stars').innerHTML = ''; build(rodsFor(top)); locked = false; row([0]); let timer = 0;
    repeat = () => void h.say('l_' + total());
    moved = () => { row([total()]); clearTimeout(timer); timer = window.setTimeout(() => { if (me === run) void h.say('l_' + total()); }, 380); };
    await h.say('v_ab_free');
  }
  async function play(i: number) {
    const me = begin(i), s = stages[i]!, gone = () => me !== run; let last = -1;
    if (i === 0 && !done) { build(1); stars(0); await demo(); if (gone()) return; }
    // Five tasks. What went wrong comes back after two others, and the next stage opens only when four of the five went well alone.
    const again: { at: number; t: FrameTask }[] = h.pending(s.id).slice(0, 2).map((t, i) => ({ at: i, t })); h.pending(s.id, []); // what went wrong at the end of the last round opens this one
    let well = 0;
    for (let k = 0; k < ROUND; k++) {
      const back = again.findIndex(x => x.at <= k), t = back >= 0 ? again.splice(back, 1)[0]!.t : frameTask(s, k, last), rods = rodsFor(s.top); guests().forEach(g => g.remove()); last = t.result; stars(k); frame.dataset.round = String(k);
      let clean = true; const skill = skillOf(t);
      if (t.kind === 'read') {
        build(rods, t.result); row(['?']); const ask = () => h.say('v_ab_read'); void ask(); clean = await choose(t.result, s, 'zaehlen', ask); if (gone()) return;
      } else {
        const sum = t.kind === 'sum', fill = t.kind === 'fill'; build(rods); row(sum ? [t.a, t.op, t.b, '=', '?'] : fill ? [t.a, '+', '?', '=', t.result] : [t.a]);
        // a Zahling is the guest: it wants as many as its own number
        $('.task').prepend(rods === 10 ? guest(t.a, 'giant_joy') : guest(t.a)); // for large numbers the stone giant is hungry
        const push = async (target: number, base: number, ...line: string[]) => { const ask = () => h.say(...line), p = reach(target, base, ask); void ask(); clean = (await p) && clean; };
        const mark = (n: number) => [...$('.task').querySelectorAll('span')].forEach((e, j) => e.classList.toggle('now', j === n)); mark(0);
        // The last two sums of a stage are worked out first. Then the child checks with the beads, and after a mistake it finds the answer there.
        let thought: boolean | null = null;
        if (sum && k >= ROUND - 2) {
          mark(4); const ask = () => h.say('v_ab_think', 'l_' + t.a, t.op === '+' ? 'l_plus' : 'l_minus', 'l_' + t.b); void ask(); thought = await choose(t.result, s, skill, ask, true); if (gone()) return;
          await h.say(thought ? 'v_ab_check' : 'v_ab_try'); if (gone()) return; mark(0);
        }
        await push(t.a, 0, t.op ? 'v_ab_show' : 'v_ab_wish', 'l_' + t.a); if (gone()) return;
        if (!t.op) { h.mark('zaehlen', clean); await praise(() => Promise.all([eat(t.a), soft('v_ab_thanks')])); if (gone()) return; }
        else {
          mark(2); { const other = t.op === '+' ? guest(t.b, rods === 10 ? 'd_idle' : undefined) : guest(0, 'raven'); if (fill) other.innerHTML = '<b>?</b>'; other.classList.add('comes'); $('.task').append(other); }
          if (fill) { await push(t.result, t.a, 'v_ab_full'); if (gone()) return; }
          else if (crossesTen(t)) { // first to the full ten, then the rest
            const ten = t.op === '+' ? Math.ceil(t.a / 10) * 10 : Math.floor(t.a / 10) * 10;
            await push(ten, t.a, t.op === '+' ? 'v_ab_full' : 'v_ab_toten', 'l_' + Math.abs(ten - t.a)); if (gone()) return;
            await push(t.result, ten, t.op === '+' ? 'v_ab_rest' : 'v_ab_resttake', 'l_' + Math.abs(t.result - ten)); if (gone()) return;
          } else { await push(t.result, t.a, t.op === '+' ? 'v_ab_add' : 'v_ab_take', 'l_' + t.b); if (gone()) return; }
          if (thought) { mark(4); await h.say('l_' + t.result, 200); if (gone()) return; }
          else { mark(fill ? 2 : 4); const ask = () => h.say(fill ? 'v_ab_howmany' : 'v_ab_sum'); void ask(); clean = (await choose(fill ? t.b : t.result, fill ? { ...s, top: 10 } : s, '', ask)) && clean; if (gone()) return; }
          if (thought !== null) clean = thought; // only what was known beforehand counts here
          row([t.a, t.op, t.b, '=', t.result]); await praise(() => Promise.all([soft('l_' + t.a, t.op === '+' ? 'l_plus' : 'l_minus', 'l_' + t.b, 'l_gleich', 'l_' + t.result), eat(t.result)])); if (gone()) return;
        }
      }
      if (gone()) return; if (clean) well++; else again.push({ at: k + 3, t }); stars(k + 1); await h.wait(200); if (gone()) return;
    }
    if (again.length) h.pending(s.id, again.map(x => x.t));
    const ready = well >= ROUND - 1;
    const isNew = ready && s.id > done; if (isNew) done = s.id; const had = h.coins(); h.finished(isNew ? s.id : done); void purse(had, h.coins()); h.sfx.win(); h.confetti(80); menu(i);
    const next = isNew && i + 1 < stages.length; await h.say(200, next ? 'v_ab_next' : ready ? 'v_super' : 'v_ab_almost', 500); if (gone()) return;
    h.rest(isNew);
  }
  /** The very first time a hand shows what to do. */
  async function demo() {
    const me = run, hand = Object.assign(document.createElement('div'), { className: 'hand', textContent: '👆' }); frame.append(hand); void h.say('v_ab_how');
    for (const n of [1, 2, 3]) {
      const b = frame.children[0]!.children[n - 1] as HTMLElement; hand.style.left = `calc(${b.style.left} + 1%)`; await h.wait(600); if (me !== run) return;
      counts[0] = n; place(); h.click(); hand.style.left = `calc(${b.style.left} + 1%)`; await h.wait(650); if (me !== run) return;
    }
    hand.remove(); await h.wait(900);
  }
  h.back(() => { run++; counting++; h.leave(); });
  $('.big').onclick = () => repeat?.();
  const start = stages.findIndex((s, i) => open(i) && s.id > done); await play(start < 0 ? Math.floor(Math.random() * stages.length) : start); // all done: every visit brings another one
}
