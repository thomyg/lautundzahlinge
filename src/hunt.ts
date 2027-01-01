// Treasure hunt at home (2027-01-01): the game names something, the child fetches it from the room and takes a picture.
// Nothing is judged, there is no wrong thing and no clock. The pictures stay on this device and never go to the server.
import { pile } from './numbers.ts';

export type Quest = { kind: 'color' | 'feel' | 'sound'; what: string } | { kind: 'count'; what: number };
/** Sounds with enough things to find in any home. */
const AT_HOME = 'maslfbhrkptdgwσ';
const COLORS: Record<string, string> = { rot: '#f0382e', blau: '#2f86f0', gelb: '#ffd21f', gruen: '#4db62a' }, FEEL: Record<string, string[]> = { weich: ['🧸', '🧦', '🐑'], rund: ['⚽', '🍊', '🍪'], laut: ['🔔', '🥁', '⏰'], gross: ['🚪', '🌳', '🛏️'] }; // three examples each: a single one looks like the very thing to fetch
export const ROUNDS = 3;

/** Three things to look for: one to warm up with the eyes or hands, the others from what the child is learning. */
export function questsFor(met: string[], numbers: boolean, top: number, random = Math.random): Quest[] {
  const mixed = <T>(a: T[]) => a.map(x => [random(), x] as const).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const color = (): Quest => ({ kind: 'color', what: mixed(Object.keys(COLORS))[0]! }), feel = (): Quest => ({ kind: 'feel', what: mixed(Object.keys(FEEL))[0]! });
  const counts = mixed(Array.from({ length: Math.max(2, Math.min(10, top) - 1) }, (_, i) => i + 2)).map((n): Quest => ({ kind: 'count', what: n }));
  if (numbers) return [random() < 0.5 ? color() : feel(), ...counts.slice(0, 2)];
  const heard = mixed(met.filter(l => AT_HOME.includes(l))).map((l): Quest => ({ kind: 'sound', what: l }));
  // whoever knows only a few sounds yet gets one of them and more for the eyes and hands
  return met.length < 5 || heard.length < 2 ? [color(), feel(), heard[0] ?? { kind: 'count', what: 2 }] : [random() < 0.5 ? color() : feel(), ...heard.slice(0, 2)];
}
export const isQuests = (x: unknown): x is Quest[] => Array.isArray(x) && x.length === ROUNDS && x.every(q => (q.kind === 'count' ? q.what >= 2 && q.what <= 10 : q.kind === 'sound' ? AT_HOME.includes(q.what) : q.kind === 'color' ? q.what in COLORS : q.kind === 'feel' && q.what in FEEL));

// ---- the treasure chest: pictures in this browser's own store
interface Find { id?: number; who: string; t: number; picture: string }
const store = (): Promise<IDBDatabase> => new Promise((ok, no) => { const r = indexedDB.open('lautlinge-funde', 1); r.onupgradeneeded = () => r.result.createObjectStore('finds', { keyPath: 'id', autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function inStore<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await store(); try { return await new Promise<T>((ok, no) => { const t = db.transaction('finds', mode), r = f(t.objectStore('finds')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); }
}
const findsOf = async (who: string) => (await inStore<Find[]>('readonly', s => s.getAll()).catch(() => [])).filter(x => x.who === who).reverse();
/** Small enough to keep hundreds: the whole picture, at most 800 pixels wide or high. */
async function shrink(f: File): Promise<string> {
  const b = await createImageBitmap(f), k = Math.min(1, 800 / Math.max(b.width, b.height)), c = Object.assign(document.createElement('canvas'), { width: Math.round(b.width * k), height: Math.round(b.height * k) });
  c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height); b.close(); return c.toDataURL('image/jpeg', 0.8);
}

export interface HuntHost {
  on(): boolean; src(name: string): string; star(on: boolean): string; mon(l: string): string; example(l: string): { w: string; pic: string } | null;
  who: string; met: string[]; numbers: boolean; top: number; today: number; first: boolean;
  say(...keys: (string | number)[]): Promise<void>; tell(...keys: (string | number)[]): Promise<void>; wait(ms: number): Promise<void>;
  sfx: Record<'right' | 'boing' | 'fly', () => void>; adults(then: () => void): void; confetti(n: number): void; back(f: (() => void) | null): void; done(): Promise<void>;
}
const CAMERA = '<svg viewBox="0 0 48 40"><path d="M5 9h9l4-6h12l4 6h9a3 3 0 0 1 3 3v22a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V12a3 3 0 0 1 3-3z" fill="#fff" stroke="#23304a" stroke-width="3" stroke-linejoin="round"/><circle cx="24" cy="22" r="9" fill="#7fd4ff" stroke="#23304a" stroke-width="3"/></svg>';
const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="#23304a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l5 5L19 7"/></svg>';
const TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="#23304a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>';
export const LENS = '<svg viewBox="0 0 24 24" fill="none" stroke="#23304a" stroke-width="2.6" stroke-linecap="round"><circle cx="10" cy="10" r="6.5" fill="#c9ecff"/><path d="M15 15l6 6"/></svg>';

export async function openHunt(h: HuntHost) {
  const $ = (s: string) => document.querySelector<HTMLElement>('#hunt ' + s)!, board = $('.board'), key = 'lautlinge-suche:' + h.who + (h.numbers ? ':zahlen' : '');
  // On small tablets the camera may push the game out of memory (Fire, 1 to 2 GB): the hunt under way is kept and goes on after a reload.
  const read = (): { day: number; k: number; quests: Quest[] } | null => { try { const x = JSON.parse(localStorage.getItem(key) ?? ''); return x.day === h.today && isQuests(x.quests) && x.k >= 0 && x.k < ROUNDS ? x : null; } catch { return null; } };
  const bar = (k: number) => ($('.stars').innerHTML = Array.from({ length: ROUNDS }, (_, i) => h.star(i < k)).join(''));

  async function chest() {
    const finds = await findsOf(h.who); if (!h.on()) return;
    h.back(() => void menu()); $('.stars').hidden = true; $('.big').hidden = true;
    board.className = 'board chest'; board.replaceChildren(...finds.map(x => { const b = document.createElement('button'), i = new Image(); i.src = x.picture; i.alt = 'Schatz'; b.append(i);
      b.onclick = () => { h.sfx.right(); h.back(() => void chest()); board.className = 'board large'; board.innerHTML = `<button class="bin" aria-label="Foto löschen">${TRASH}</button>`; board.prepend(i);
        $('.bin').onclick = () => h.adults(() => void inStore('readwrite', s => s.delete(x.id!)).then(chest)); };
      return b; }));
  }
  async function menu() {
    const finds = await findsOf(h.who); if (!h.on()) return; if (!finds.length || read()) return hunt();
    h.back(null); $('.stars').hidden = $('.big').hidden = true; board.className = 'board menu';
    board.innerHTML = `<button class="seek" aria-label="Schatzsuche starten">${LENS}</button><button class="mine" aria-label="Meine Schätze"><img src="${h.src('chestopen')}" alt=""><b>${finds.length}</b></button>`;
    $('.seek').onclick = () => void hunt(); $('.mine').onclick = () => { void h.say('v_hu_chest'); void chest(); };
  }
  async function hunt() {
    const kept = read(), quests = kept?.quests ?? questsFor(h.met, h.numbers, h.top), prints: string[] = [];
    h.back(null); $('.stars').hidden = $('.big').hidden = false;
    for (let k = kept?.k ?? 0; k < ROUNDS; k++) {
      localStorage.setItem(key, JSON.stringify({ day: h.today, k, quests })); bar(k);
      const q = quests[k]!, like = q.kind === 'sound' ? h.example(q.what) : null;
      const line = q.kind === 'sound' ? ['v_hu_sound', 150, 'l_' + q.what] : q.kind === 'count' ? ['v_hu_count', 150, 'l_' + q.what] : ['v_hu_' + q.what];
      const sign = q.kind === 'color' ? `<i class="blob" style="background:${COLORS[q.what]}"></i>` : q.kind === 'feel' ? FEEL[q.what]!.map(x => `<span>${x}</span>`).join('') : q.kind === 'sound' ? h.mon(q.what) : `<b>${q.what}</b><div>${pile(Number(q.what), '⭐')}</div>`;
      board.className = 'board seeking';
      board.innerHTML = `<button class="sign ${q.kind}" aria-label="Aufgabe hören">${sign}</button><div class="act">${like ? `<button class="like" aria-label="Hilfe: ein Beispiel">💡</button>` : ''}<label class="snap" aria-label="Foto machen">${CAMERA}<input type="file" accept="image/*" capture="environment"></label><button class="found" aria-label="Gefunden, ohne Foto">${TICK}</button></div>`;
      const ask = () => h.say(...line, 300, 'v_hu_snap', ...(h.first && k === 0 ? [400, 'v_hu_tick'] : [])); $('.big').onclick = $('.sign').onclick = () => void ask();
      if (like) $('.like').onclick = () => { $('.like').innerHTML = like.pic; void h.say('v_hu_like', 'w_' + like.w, 200, 'l_' + q.what); };
      void (k || kept ? ask() : h.tell('v_hu_start', 300).then(ask));
      const picture = await new Promise<string | null>(ok => {
        const input = $('.snap input') as HTMLInputElement; let busy = false;
        input.onchange = async () => { const f = input.files?.[0]; input.value = ''; if (!f || busy) return; busy = true; $('.snap').classList.add('wait'); const p = await shrink(f).catch(() => null);
          // kept at once, also when the child has already gone back; full storage or private browsing: the picture is shown all the same
          if (p) await inStore('readwrite', s => s.add({ who: h.who, t: Date.now(), picture: p } satisfies Find)).catch(e => console.warn('find not kept', e)); busy = false; $('.snap')?.classList.remove('wait'); if (p) ok(p); else h.sfx.boing(); };
        $('.found').onclick = () => !busy && ok(null);
      });
      if (!h.on()) return; if (picture) prints.push(picture);
      if (k + 1 < ROUNDS) localStorage.setItem(key, JSON.stringify({ day: h.today, k: k + 1, quests })); else localStorage.removeItem(key);
      bar(k + 1); h.sfx.right(); h.confetti(25); board.className = 'board shown'; board.innerHTML = '<div class="print"></div>';
      if (picture) { const i = new Image(); i.src = picture; i.alt = 'Dein Fund'; $('.print').append(i); } else $('.print').innerHTML = TICK;
      await h.say(250, 'v_hu_name'); await h.wait(2600); // time to say it aloud
    }
    board.className = 'board end'; board.innerHTML = `<img src="${h.src('chestopen')}" alt="">`; for (const p of prints) { const i = new Image(); i.src = p; i.alt = ''; i.className = 'mini'; board.append(i); }
    h.sfx.fly(); await h.say(300, prints.length ? 'v_hu_end' : 'v_super'); await h.done();
  }
  await menu();
}
