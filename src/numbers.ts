// The number game's content: which numbers come when, the sums, and their pictures. No game code in here.
// Regions 0-8: counting, plus and minus up to ten. 9 and 10: up to twenty. 11: whole tens. 12-15: up to a hundred.

export interface NumberSetting { max: 5 | 10 | 20 | 100; minus: boolean; abacus: 10 | 20 | 100 }
export const NUMBER_DEFAULT: NumberSetting = { max: 100, minus: true, abacus: 100 };

/** One to max, then the zero: nothing is harder to grasp than something. */
export const numberOrder = (max: number): string[] => [...Array.from({ length: Math.min(10, max) }, (_, i) => String(i + 1)), '0'];
/** How many of them live up to region k. The zero arrives in the ninth region, once taking away is familiar. */
export const numbersAt = (k: number, max: number): number => (k >= 8 ? Math.min(10, max) + 1 : Math.min(10, max, k + 3));
/** The highest number in region k. */
export const topAt = (k: number, max: number): number => Math.min(max, k <= 8 ? Math.min(10, k + 3) : k <= 10 ? 20 : 100);

export interface Task { a: number; op: '' | '+' | '−'; b: number; result: number }
const pick = <T>(a: T[], random: () => number): T => a[Math.floor(random() * a.length)]!;

/** 47 and 74: said and written the other way round, the mistake every German child makes. */
export const swapped = (n: number): number | null => (n > 20 && n < 100 && n % 10 && n % 11 ? (n % 10) * 10 + Math.floor(n / 10) : null);
/** Numbers above ten that a visit to region k is about. They are no friends to catch: two Zahlinge stand side by side for them. */
export function bigNumbers(k: number, max: number, random = Math.random): string[] {
  const top = topAt(k, max); if (top <= 10) return [];
  if (top <= 20) return Array.from({ length: top - 10 }, (_, i) => String(i + 11));
  if (k === 11) return ['20', '30', '40', '50', '60', '70', '80', '90', '100'];
  const out = new Set<number>();
  while (out.size < 10) { const n = 11 + Math.floor(random() * 89), s = swapped(n); out.add(n); if (s && s > 10 && out.size < 7) out.add(s); }
  return [...out].map(String);
}
/** Wrong answers for a number above ten: turned round, one off, ten off. */
export function nearBig(n: number, k: number, max: number, random = Math.random): string[] {
  const top = topAt(k, max), s = swapped(n), rest = (k === 11 && n % 10 === 0 ? [n - 10, n + 10, n - 20, n + 20] : [n - 1, n + 1, n - 10, n + 10]).filter(x => x > (n > 20 ? 10 : 8) && x <= top).sort(() => random() - 0.5);
  return [...new Set([...(s && s <= top ? [s] : []), ...rest])].map(String);
}

/** Does the sum step over a ten? */
export const crossesTen = (t: Pick<Task, 'a' | 'op' | 'b'>) => (t.op === '+' ? (t.a % 10) + (t.b % 10) > 10 : t.op === '−' && t.a % 10 < t.b % 10 && t.a !== 10);
/** What a task trains: counting, plus and minus up to 10, 20 and 100, and stepping over a ten. */
export const skillOf = (t: Pick<Task, 'a' | 'op' | 'b' | 'result'>): string => { const high = Math.max(t.a, t.result); return !t.op ? 'zaehlen' : crossesTen(t) ? 'ueber' : (t.op === '+' ? 'plus' : 'minus') + (high <= 10 ? 10 : high <= 20 ? 20 : 100); };
/** Is this sum right for region k? Crossing a ten comes last. */
function fits(a: number, op: '+' | '−', b: number, k: number): boolean {
  const crosses = crossesTen({ a, op, b }), high = Math.max(a, op === '+' ? a + b : a);
  if (high <= 10) return true;
  if (k <= 9) return !crosses;
  if (high <= 20) return true;
  if (k === 11) return a % 10 === 0 && b % 10 === 0;
  return k <= 13 ? !crosses && (b < 10 || b % 10 === 0) : !crosses || b < 10;
}
/** A task with this result that fits region k: first only counting, then plus as well, then minus. Never above the region's highest number. */
export function makeTask(result: number, k: number, set: NumberSetting, o: { op?: '+' | '−'; sum?: boolean; weight?: (skill: string) => number } = {}, random = Math.random): Task {
  const top = topAt(k, set.max), plus: Task[] = [], minus: Task[] = [], ops: Task['op'][] = [];
  for (let a = 1; a < result; a++) if (fits(a, '+', result - a, k)) plus.push({ a, op: '+', b: result - a, result });
  if (set.minus) for (let a = result + 1; a <= top; a++) if (fits(a, '−', a - result, k)) minus.push({ a, op: '−', b: a - result, result });
  // Late places ask for late sums: small ones only when nothing else has this result, or when just they are the weak spot.
  const floor = k >= 12 ? 20 : k >= 9 ? 10 : k >= 6 ? 4 : 0, late = (t: Task) => Math.max(t.a, t.result) > floor || (o.weight?.(skillOf(t)) ?? 1) >= 2, some = [...plus, ...(k >= 6 ? minus : [])].some(late);
  const fit = (l: Task[]) => (l.some(late) ? l.filter(late) : l);
  if (o.op === '−' && minus.length) ops.push('−');
  else {
    if (plus.length && (k >= 3 || o.sum) && (!some || plus.some(late) || !minus.length)) ops.push('+', '+');
    if (minus.length && k >= 6) ops.push('−', '−');
    if (!ops.length || (k < 6 && !o.sum) || (result > 10 && !o.sum && k <= 12)) ops.push('');
  }
  // Where stepping over the ten is new, two sums in five do it.
  if (!o.op && ops.some(x => x) && (k === 10 || k >= 14 || (k > 10 && set.max === 20)) && random() < 0.4) { const over = [...plus, ...minus].filter(crossesTen); if (over.length) return pick(over, random); }
  const op = pick(ops, random);
  if (!op) return { a: result, op, b: 0, result };
  // what the child is weak at comes twice as often, what it is sure of half as often
  const list = o.op ? fit(op === '+' ? plus : minus) : ops.includes('') ? fit(op === '+' ? plus : minus) : [...(ops.includes('+') ? fit(plus) : []), ...(ops.includes('−') ? fit(minus) : [])], weigh = (t: Task) => o.weight?.(skillOf(t)) ?? 1;
  let x = random() * list.reduce((a, t) => a + weigh(t), 0);
  return list.find(t => (x -= weigh(t)) < 0) ?? list.at(-1)!;
}

/** Four numbers in a row, one of them missing; from the seventh region on also backwards, near the end in twos, fives and tens. */
export function makeRow(k: number, max: number, random = Math.random): { row: string[]; gap: number } {
  const top = topAt(k, max), n = Math.min(4, top), step = top <= 20 ? 1 : k === 11 ? 10 : pick(k <= 13 ? [1, 1, 10] : [1, 10, 2, 5], random);
  const low = top > 10 && step === 1 ? Math.min(8, top - n) : 0, most = top - (n - 1) * step;
  const first = step === 10 || step === 5 || step === 2 ? step * (1 + Math.floor(random() * Math.floor(most / step))) : low + 1 + Math.floor(random() * (most - low));
  const row = Array.from({ length: n }, (_, i) => String(first + i * step));
  if (k >= 6 && random() < 0.35) row.reverse();
  return { row, gap: 1 + Math.floor(random() * (n - 1)) };
}

/** "5 + ? = 7", later "7 + ? = 10": a number is made of parts, and knowing them is the key to stepping over the ten. */
export function makeGap(k: number, random = Math.random): Task { const result = k >= 10 && random() < 0.4 ? 20 : k >= 7 ? 10 : 5 + Math.floor(random() * Math.max(1, Math.min(5, k - 1))), low = Math.max(0, result - 10), a = low + 1 + Math.floor(random() * (result - low - 1)); return { a, op: '+', b: result - a, result }; }

/** The same numbers once more: turned round, or undone. 3 + 5 brings 5 + 3 or 8 − 3, and 8 − 3 brings 5 + 3. */
export function related(t: Task, minus: boolean, random = Math.random): Task | null {
  if (!t.op) return null; const turned: Task | null = t.op === '+' && t.a !== t.b ? { a: t.b, op: '+', b: t.a, result: t.result } : null, undone: Task | null = t.op === '−' ? { a: t.result, op: '+', b: t.b, result: t.a } : minus ? { a: t.result, op: '−', b: t.b, result: t.a } : null;
  const both = [turned, undone].filter((x): x is Task => !!x && x.a > 0); return both.length ? pick(both, random) : null;
}
/** What has to go well before the gate of a late place opens, or null where the chosen range brings nothing new. */
export const needAt = (k: number, max: number): RegExp | null => (k < 9 || max <= 10 ? null : k === 9 ? /^(plus|minus)20$/ : k === 10 || k >= 14 || max === 20 ? /^ueber$/ : /^(plus|minus)100$/);

/** The way over the ten in words: 49 + 5 is 49 + 1 = 50, and 4 more. Nothing for sums that stay inside. */
export function way(t: Task): string[] {
  if (!crossesTen(t)) return [];
  if (t.op === '−' && t.a % 10 === 0) return ['v_way_open', 'l_10', 'l_minus', soundOf(String(t.b % 10)), 'l_gleich', soundOf(String(10 - (t.b % 10))), 'v_way_so', soundOf(String(t.result))]; // 50 − 7: one ten is opened
  const ten = t.op === '+' ? Math.ceil(t.a / 10) * 10 : Math.floor(t.a / 10) * 10, first = Math.abs(ten - t.a), op = soundOf(t.op);
  return [soundOf(String(t.a)), op, soundOf(String(first)), 'l_gleich', soundOf(String(ten)), 'v_way_rest', op, soundOf(String(t.b - first))];
}

/** The parts of a task as they stand in the row and as they are spoken. */
export const tokens = (t: Task): string[] => (t.op ? [String(t.a), t.op, String(t.b)] : [String(t.a)]);
export const soundOf = (x: string) => 'l_' + ({ '+': 'plus', '−': 'minus', '=': 'gleich' }[x] ?? x);
export const spoken = (t: Task): string[] => (t.op ? tokens(t).map(soundOf) : ['v_howmany']);

const THINGS = ['🍎', '🍌', '🍓', '🐟', '🐞', '🌷', '⚽', '🧁', '🐥', '⭐'];
export const randomThing = (random = Math.random) => pick(THINGS, random);

/** Things to count in rows of five, like fingers on a hand. The last `gone` are crossed out, from `second` on they form a group of their own. */
export function pile(n: number, what: string, o: { gone?: number; split?: number; square?: boolean; box?: [number, number] } = {}): string {
  if (n > 20) return rods(n, o);
  const across = o.box ? o.box[0] : o.square && n <= 6 ? (n <= 4 ? 2 : 3) : 5; // few things fill a square place better in short rows
  const groups = o.split ? [o.split, n - o.split] : [n], cells: [number, number][] = [];
  // two heaps lie side by side as long as they are small, so that the things are large enough to count
  if (groups.length > 1 && n <= 10) { let x = 0; for (const g of groups) { const c = Math.min(3, g); for (let i = 0; i < g; i++) cells.push([x + (i % c), Math.floor(i / c)]); x += c + 0.6; } }
  else { let y = 0; for (const g of groups) { for (let i = 0; i < g; i++) cells.push([i % across, y + Math.floor(i / across)]); y += Math.ceil(g / across) + (groups.length > 1 ? 0.35 : 0); } }
  const cols = o.box?.[0] ?? Math.max(1, ...cells.map(c => c[0] + 1)), rows = o.box?.[1] ?? Math.max(1, ...cells.map(c => c[1] + 1)), W = cols * 20 + 4, H = rows * 20 + 4;
  const body = cells.map(([x, r], i) => {
    const cx = x * 20 + 12, cy = r * 20 + 12, off = o.gone && i >= n - o.gone;
    return `<text x="${cx}" y="${cy + 5.6}" text-anchor="middle" font-size="16"${off ? ' opacity=".35"' : ''}>${what}</text>${off ? `<path d="M${cx - 7} ${cy + 7}L${cx + 7} ${cy - 7}" stroke="#d2281e" stroke-width="2.6" stroke-linecap="round"/>` : ''}`;
  }).join('');
  return `<svg class="pile" viewBox="0 0 ${W} ${H}">${n ? body : '<rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="#23304a" stroke-width="1.2" stroke-dasharray="3 2.4"/>'}</svg>`;
}
export function taskPile(t: Task, what: string): string {
  const high = Math.max(t.a, t.result);
  if (t.op && high <= 20) return frames(high, t.op === '+' ? { split: t.a } : { gone: t.b });
  return pile(high, what, t.op === '−' ? { gone: t.b } : t.op === '+' ? { split: t.a } : {});
}
/** Two fields of ten: 8 + 5 fills the first to ten and leaves three in the second, so the way over the ten can be seen. */
export function frames(n: number, o: { gone?: number; split?: number } = {}): string {
  const cell = (i: number) => {
    const x = 11 + (i % 5) * 13 + (i >= 10 ? 74 : 0), y = 12 + Math.floor((i % 10) / 5) * 14, on = i < n, off = !!o.gone && on && i >= n - o.gone;
    return `<circle cx="${x}" cy="${y}" r="5.4" fill="${!on ? '#fff' : o.split && i >= o.split ? '#4aa8f0' : '#e5322d'}" ${off ? 'opacity=".4"' : ''} stroke="#23304a" stroke-width="1.3"/>${off ? `<path d="M${x - 5} ${y + 5}L${x + 5} ${y - 5}" stroke="#23304a" stroke-width="2.2" stroke-linecap="round"/>` : ''}`;
  };
  return `<svg class="pile" viewBox="0 0 ${n > 10 ? 150 : 75} 38"><rect x="3" y="3" width="69" height="32" rx="5" fill="#fff" stroke="#23304a" stroke-width="1.6"/>${n <= 10 ? '' : `<rect x="77" y="3" width="69" height="32" rx="5" fill="#fff" stroke="#23304a" stroke-width="1.6"/>`}${Array.from({ length: n > 10 ? 20 : 10 }, (_, i) => cell(i)).join('')}</svg>`;
}

/** Tens as rods of ten, ones as single beads: 47 is seen as four rods and seven. The last `gone` are crossed out, `split` parts two sums. */
function rods(n: number, o: { gone?: number; split?: number }): string {
  let x = 4; const out: string[] = [], cross = (cx: number, h: number) => `<path d="M${cx - 5} ${4 + h}L${cx + 5} 4" stroke="#d2281e" stroke-width="2.6" stroke-linecap="round"/>`;
  const group = (tens: number, ones: number, colour: string, tensGone = 0, onesGone = 0) => {
    for (let i = 0; i < tens; i++, x += 9) out.push(`<rect x="${x}" y="4" width="7" height="60" rx="3" fill="${colour}" stroke="#23304a" stroke-width="1.4"/>${Array.from({ length: 9 }, (_, j) => `<path d="M${x} ${10 + j * 6}h7" stroke="#23304a" stroke-width="${j === 4 ? 1.8 : 0.7}"/>`).join('')}${i >= tens - tensGone ? cross(x + 3.5, 60) : ''}`);
    if (tens) x += 3;
    for (let i = 0; i < ones; i++) { const cx = x + 4.5 + Math.floor(i / 5) * 11, cy = 10 + (i % 5) * 12; out.push(`<circle cx="${cx}" cy="${cy}" r="4.6" fill="#ffd21f" stroke="#23304a" stroke-width="1.4"/>${i >= ones - onesGone ? `<path d="M${cx - 5} ${cy + 5}L${cx + 5} ${cy - 5}" stroke="#d2281e" stroke-width="2.4" stroke-linecap="round"/>` : ''}`); }
    if (ones) x += Math.ceil(ones / 5) * 11;
  }, T = (m: number) => Math.floor(m / 10);
  // Tens are red and ones are yellow everywhere; a second heap only stands apart.
  if (o.split) { group(T(o.split), o.split % 10, '#f0685e'); x += 9; group(T(n - o.split), (n - o.split) % 10, '#f0685e'); }
  else { const gone = o.gone ?? 0, broken = n % 10 < gone % 10 ? 1 : 0; group(T(n) - broken, (n % 10) + broken * 10, '#f0685e', T(gone), gone % 10); } // 43 − 7: one rod is broken into ten
  return `<svg class="pile" viewBox="2 2 ${x - 1} 64">${out.join('')}</svg>`;
}

/** The number as dots on a field of ten: seen at a glance, without counting. */
export function dots(n: number): string {
  if (n > 10) return rods(n, {});
  const all = Array.from({ length: 10 }, (_, i) => `<circle cx="${14 + (i % 5) * 18}" cy="${i < 5 ? 38 : 62}" r="7.4" fill="${i < n ? '#e5322d' : '#fff'}" stroke="#23304a" stroke-width="2"/>`).join('');
  return `<svg viewBox="0 0 100 100"><rect x="2" y="24" width="96" height="52" rx="9" fill="#fff" stroke="#23304a" stroke-width="2.5"/>${all}</svg>`;
}

/** A number as a German word, the ones before the tens. */
export function numberWord(n: number): string {
  const ones = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
  if (n < 20) return ones[n]!;
  if (n === 100) return 'hundert';
  const ten = ['zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'][Math.floor(n / 10) - 2]!, one = n % 10;
  return one ? (one === 1 ? 'ein' : ones[one]!) + 'und' + ten : ten;
}
