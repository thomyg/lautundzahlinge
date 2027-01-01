// The parents' page: words with photos, the children, and every line to speak anew. Each change is saved at once.
import { ABACUS_LINES, ACH, BIG_NUMBERS, HOW, LINES, NUMBER_LINES, NUMBER_WORDS } from './lines.ts';
import { validDate } from './cake.ts';
import { letterInsight, numberInsight, type Insight } from './insight.ts';
import { numberOrder, numbersAt } from './numbers.ts';
import { GUEST, BUILTIN, DEFAULTS, knownAt, label, ORDER, PLACES, SYLLABLES, canSpell, cleanWord, guessBeats, levelOf, numbersOf, validWord, type Config, type Hero, type WordSetting } from './words.ts';

declare const __ASSETS__: string, __SOUNDS__: string[];
const main = document.querySelector<HTMLElement>('#main')!, note = document.querySelector<HTMLElement>('#note')!, file = document.querySelector<HTMLInputElement>('#file')!;
const ORIGINAL = new Set(__SOUNDS__), LEVEL = ['', 'leicht', 'mittel', 'schwer'], FIGURE = { girl: 'Mädchen, blond, lila Jacke', teal: 'Mädchen, blond, türkis', violet: 'Mädchen, blond, ganz in Violett', boy: 'Bub, blond, Brille', dad: 'Papa mit Bart' };
let config: Config = DEFAULTS;

let saves: Record<string, { t: number; s: Record<string, number> }> = {};
let before: string[] = [];
const load = async () => { [saves, before] = await Promise.all([call<typeof saves>('/api/saves', 'GET'), call<string[]>('/api/before', 'GET')]); };

let hide = 0;
function say(text: string, bad = false) { note.textContent = text; note.className = bad ? 'bad' : ''; clearTimeout(hide); hide = window.setTimeout(() => (note.textContent = ''), bad ? 7000 : 2500); }
async function call<T>(path: string, method: string, body?: BodyInit): Promise<T> {
  const r = await fetch(path, { method, body }).catch(() => { throw new Error('Keine Verbindung. Ist Tailscale an?'); });
  const j = await r.json(); if (!r.ok) throw new Error(j.error); return j;
}
const guard = <A extends unknown[]>(f: (...a: A) => Promise<unknown>) => (...a: A) => void f(...a).catch(e => say(e.message, true));
async function save(change: Partial<Config>, done = 'Gespeichert') {
  config = await call<Config>('/api/config', 'PUT', JSON.stringify({ ...config, ...change })); draw(); say(done);
}
function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> & Record<string, unknown> = {}, ...kids: (Node | string | null | undefined)[]) {
  const e = document.createElement(tag); Object.assign(e, props); e.append(...kids.filter(k => k != null) as (Node | string)[]); return e;
}
const title = (w: string) => w[0]!.toUpperCase() + w.slice(1);

// ---- photos: cut to a square and made small here, so that no large original ever leaves the phone
let picked: ((f: File) => void) | null = null;
file.onchange = () => { const f = file.files?.[0]; file.value = ''; if (f) picked?.(f); };
const choose = (then: (photo: string) => Promise<unknown> | void) => { picked = guard(async (f: File) => {
  const bitmap = await createImageBitmap(f).catch(() => { throw new Error('Dieses Bild kann ich nicht lesen.'); }), side = Math.min(bitmap.width, bitmap.height), c = el('canvas', { width: 600, height: 600 });
  // a little above the middle: on upright photos of people that is where the face is
  c.getContext('2d')!.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) * 0.35, side, side, 0, 0, 600, 600);
  const blob = await new Promise<Blob>((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('Dieses Bild kann ich nicht lesen.'))), 'image/jpeg', 0.86));
  await then((await call<{ photo: string }>('/api/photo', 'POST', blob)).photo);
}); file.click(); };

// ---- voice
let audio: HTMLAudioElement | null = null, recorder: MediaRecorder | null = null;
const keySound = (key: string) => config.sounds[key] ? `/data/sound/${encodeURIComponent(key)}.mp3?v=${config.sounds[key]}` : ORIGINAL.has(key) ? `${__ASSETS__}/sound/${encodeURIComponent(key)}.mp3` : null;
function play(key: string) { audio?.pause(); const url = keySound(key); if (url) { audio = new Audio(url); audio.play().catch(() => say('Der Ton lässt sich nicht abspielen.', true)); } }
function voice(key: string, name: string) {
  const rec = el('button', { className: 'rec', type: 'button', textContent: config.sounds[key] ? 'Neu aufnehmen' : 'Aufnehmen', ariaLabel: `${name} aufnehmen` });
  rec.onclick = guard(async () => {
    if (recorder) { if (rec.classList.contains('on')) recorder.stop(); return; }
    audio?.pause();
    if (!navigator.mediaDevices) throw new Error('Aufnehmen geht nur über die https-Adresse.');
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } }).catch(() => { throw new Error('Das Mikrofon ist nicht freigegeben. Bitte im Browser für diese Seite erlauben.'); });
    const r = recorder = new MediaRecorder(stream), parts: Blob[] = [], stop = setTimeout(() => r.stop(), 15_000);
    r.ondataavailable = e => parts.push(e.data);
    r.onstop = guard(async () => {
      clearTimeout(stop); recorder = null; stream.getTracks().forEach(t => t.stop()); rec.classList.remove('on'); rec.textContent = 'Speichert …'; rec.disabled = true;
      try { config.sounds = await call('/api/sound/' + encodeURIComponent(key), 'POST', new Blob(parts, { type: r.mimeType })); say('Aufgenommen'); play(key); }
      finally { refresh(); }
    });
    r.start(); rec.classList.add('on'); rec.textContent = 'Stopp';
  });
  const box = el('span', { className: 'flat' }), refresh = () => box.replaceWith(voice(key, name));
  box.append(rec, el('button', { type: 'button', textContent: 'Anhören', ariaLabel: `${name} anhören`, disabled: !keySound(key), onclick: () => play(key) }));
  if (config.sounds[key]) box.append(el('button', { type: 'button', textContent: ORIGINAL.has(key) ? 'Original zurück' : 'Aufnahme löschen', onclick: guard(async () => { config.sounds = await call('/api/sound/' + encodeURIComponent(key), 'DELETE'); refresh(); say('Aufnahme gelöscht'); }) }));
  return box;
}

// ---- words
let search = '', mine = false, draft: { w: string; photo?: string } = { w: '' };
const setting = (w: string): WordSetting => config.words.find(s => s.w === w) ?? { w };
const put = (s: WordSetting) => save({ words: [...config.words.filter(x => x.w !== s.w), s] });
function select(label: string, value: string, options: [string, string][], change: (v: string) => void) {
  const s = el('select', { onchange: () => change(s.value) }, ...options.map(([v, t]) => el('option', { value: v, textContent: t }))); s.value = value; return el('label', {}, label, s);
}
function picture(photo: string | undefined, drawn: string | undefined, name: string, then: (p: string) => Promise<unknown> | void) {
  const b = el('button', { type: 'button', className: 'pic', ariaLabel: `Foto für ${name} wählen`, onclick: () => choose(then) });
  if (photo) b.append(el('img', { src: '/data/photo/' + photo, alt: '' })); else if (drawn) b.innerHTML = drawn; else { b.textContent = 'Foto wählen'; b.classList.add('empty'); } return b;
}
function wordRow(w: string) {
  const s = setting(w), b = BUILTIN.find(x => x.w === w);
  return el('li', { className: s.off ? 'off' : '' }, picture(s.photo, b?.pic, title(w), p => put({ ...s, photo: p, off: false })),
    el('div', {}, el('div', { className: 'word', textContent: title(w) }), el('div', { className: 'quiet', textContent: s.off ? 'ausgeschaltet' : canSpell(w) ? 'zum Hören und Lesen' : 'nur zum Hören' })),
    el('div', { className: 'tools' },
      select('Silben', String(s.beats ?? b?.beats ?? guessBeats(w)), [1, 2, 3, 4, 5].map(n => [String(n), String(n)]), guard(v => put({ ...s, beats: Number(v) }))),
      select('Schwierigkeit', String(s.level ?? 0), [['0', `automatisch (${LEVEL[levelOf(w)]})`], ['1', 'leicht'], ['2', 'mittel'], ['3', 'schwer']], guard(v => put({ ...s, level: Number(v) as 1 }))),
      voice('w_' + w, title(w)),
      b && s.photo ? el('button', { type: 'button', textContent: 'Foto entfernen', onclick: guard(() => put({ ...s, photo: undefined })) }) : null,
      b ? el('button', { type: 'button', textContent: s.off ? 'Einschalten' : 'Ausschalten', onclick: guard(() => put({ ...s, off: !s.off })) })
        : el('button', { type: 'button', textContent: 'Löschen', onclick: guard(async () => { if (confirm(`„${title(w)}“ löschen?`)) await save({ words: config.words.filter(x => x.w !== w) }, 'Gelöscht'); }) })));
}
function words() {
  const list = el('ul'), own = config.words.filter(s => s.own).map(s => s.w).reverse();
  let all = false;
  const fill = () => {
    const hits = [...own, ...BUILTIN.map(b => b.w).sort((a, b) => Number(!!setting(b).photo) - Number(!!setting(a).photo))].filter(w => w.includes(cleanWord(search)) && (!mine || own.includes(w) || setting(w).photo)), few = all || search ? hits : hits.slice(0, 12);
    list.replaceChildren(...few.map(wordRow), ...(few.length < hits.length ? [el('button', { type: 'button', textContent: `Alle ${hits.length} Wörter zeigen`, onclick: () => { all = true; fill(); } })] : []));
  };
  fill();
  const input = el('input', { type: 'text', value: draft.w, maxLength: 14, autocapitalize: 'words', autocomplete: 'off', spellcheck: false, oninput: () => { draft.w = input.value; } });
  const add = guard(async () => {
    const w = cleanWord(draft.w);
    if (!validWord(w)) throw new Error('Bitte ein einzelnes Wort mit 2 bis 14 Buchstaben.');
    if (config.words.some(s => s.w === w && s.own)) throw new Error(`„${title(w)}“ gibt es schon.`);
    if (!draft.photo) throw new Error('Bitte noch ein Foto wählen.');
    const known = BUILTIN.some(b => b.w === w), photo = draft.photo; draft = { w: '' };
    await put({ ...setting(w), photo, off: false, ...(known ? {} : { own: true }) }); say(keySound('w_' + w) ? 'Gespeichert' : 'Gespeichert. Jetzt noch das Wort aufnehmen.');
  });
  main.replaceChildren(
    el('h2', { textContent: 'Neues Wort' }),
    el('div', { className: 'add' }, el('form', { onsubmit: (e: Event) => { e.preventDefault(); add(); } }, picture(draft.photo, undefined, 'das neue Wort', p => { draft.photo = p; draw(); }),
      el('div', { className: 'fields' }, el('label', {}, 'Wort', input), el('button', { className: 'main', textContent: 'Wort hinzufügen' })))),
    el('p', { className: 'quiet', textContent: 'Wörter mit eigenem Foto kommen im Spiel öfter dran. Ohne Aufnahme liest das Gerät das Wort vor.' }),
    el('h2', { textContent: 'Alle Wörter' }),
    el('div', { className: 'bar' }, el('input', { type: 'text', value: search, placeholder: 'Suchen', ariaLabel: 'Wörter suchen', oninput: (e: Event) => { search = (e.target as HTMLInputElement).value; fill(); } }),
      el('button', { type: 'button', ariaPressed: String(mine), textContent: mine ? 'Alle zeigen' : 'Nur eigene', onclick: () => { mine = !mine; draw(); } })), list);
}

// ---- children
const unfolded = new Set(['Kind']);
function children() {
  const put = (h: Hero) => save({ heroes: config.heroes.map(x => (x.id === h.id ? h : x)) });
  const state = (h: Hero) => {
    const abc = saves[h.id + '/abc']?.s ?? {}, num = saves[h.id + '/zahlen']?.s ?? {}, met = (s: Record<string, number>) => Object.entries(s).filter(([k, v]) => /^n:/.test(k) && !/^n:(1[1-9]|[2-9]\d|100)$/.test(k) && v > 0).length;
    const parts = [met(abc) ? `${met(abc)} von 35 Lauten, Gebiet ${(abc.lvl ?? 0) + 1}` : '', met(num) ? `${met(num)} von 11 Zahlen, Gebiet ${(num.lvl ?? 0) + 1}` : '', num['ab:stage'] ? `Rechenrahmen Stufe ${num['ab:stage']} geschafft` : ''].filter(Boolean);
    return parts.length ? parts.join(' · ') : 'Noch nicht gespielt';
  };
  const insight = (title: string, x: Insight) => {
    const line = (label: string, items: string[]) => items.length ? el('p', {}, el('b', { textContent: label + ' ' }), items.join(', ')) : null;
    return x.sure.length + x.learning.length + x.stuck.length ? el('div', { className: 'insight wide' }, el('h3', { textContent: title }), line('Sicher:', x.sure), line('Übt gerade:', x.learning), line('Hakt bei:', x.stuck), x.tip ? el('p', { className: 'quiet', textContent: 'Tipp: ' + x.tip }) : null) : null;
  };
  /** A child that already knows some of it starts further on; what lies before counts as met, not as sure. */
  const begin = async (h: Hero, mode: 'abc' | 'zahlen', lvl: number) => {
    if (!confirm(`${h.name} beginnt bei ${mode === 'abc' ? 'den Buchstaben' : 'den Zahlen'} im Gebiet „${PLACES[lvl]}“. Den jetzigen Stand kannst du zurückholen.`)) return draw();
    const old = saves[`${h.id}/${mode}`]?.s ?? {}, met = mode === 'abc' ? [...ORDER].slice(0, lvl ? knownAt(lvl - 1) : 0) : numberOrder(10).slice(0, lvl ? numbersAt(lvl - 1, 100) : 0), s: Record<string, number> = { ...old, lvl, charge: 0, king: lvl > 5 ? 1 : 0, dragon: lvl > 11 ? 1 : 0 };
    for (const l of met) s['n:' + l] = Math.max(2, s['n:' + l] ?? 0);
    const t = Date.now(), key = `lautlinge:${h.id}${mode === 'abc' ? '' : ':zahlen'}`; await call(`/api/save/${h.id}/${mode}?keep=1`, 'PUT', JSON.stringify({ t, s })); localStorage.setItem(key, JSON.stringify(s)); localStorage.setItem(key + '#t', String(t)); await load(); draw(); say('Gespeichert');
  };
  // folded groups; what was open stays open when the page is drawn anew
  const group = (name: string, ...tools: (Node | null)[]) => { const d = el('details', { className: 'group wide', open: unfolded.has(name) }, el('summary', { textContent: name }), el('div', { className: 'tools' }, ...tools)); d.ontoggle = () => (d.open ? unfolded.add(name) : unfolded.delete(name)); return d; };
  const restore = async (h: Hero) => { await call('/api/before/' + h.id, 'POST'); await load(); draw(); say(`${h.name}: letzter Stand ist wieder da`); };
  const reset = async (h: Hero) => {
    if (!confirm(`${h.name}: ganz von vorne beginnen? Buchstaben, Zahlen, Rechenrahmen und Baumhaus sind dann leer. Den letzten Stand kannst du zurückholen.`)) return;
    const t = Date.now(); for (const mode of ['abc', 'zahlen']) { await call(`/api/save/${h.id}/${mode}`, 'PUT', JSON.stringify({ t, s: {} })); const key = `lautlinge:${h.id}${mode === 'abc' ? '' : ':zahlen'}`; localStorage.setItem(key, '{}'); localStorage.setItem(key + '#t', String(t)); }
    await load(); draw(); say(`${h.name} beginnt von vorne`);
  };
  const birthday = (h: Hero) => { const i: HTMLInputElement = el('input', { type: 'date', value: h.birthday ?? '', max: new Date().toISOString().slice(0, 10), // only when the field is left: while typing, the year passes through 0002
      onblur: guard(async () => { if (i.value === (h.birthday ?? '') && !i.validity.badInput) return; if (i.validity.badInput || (i.value && !validDate(i.value))) throw new Error('Dieses Datum passt nicht.'); await put({ ...h, birthday: i.value || undefined }); }) }); return el('label', {}, 'Geburtstag (dann gibt es Torte)', i); };
  main.replaceChildren(el('h2', { textContent: 'Wer spielt?' }), el('p', { className: 'quiet', textContent: 'Jedes Kind hat seinen eigenen Spielstand, auf allen Geräten denselben. Der Name wird im Spiel einmal zum Zauberwort.' }),
    el('ul', {}, ...config.heroes.map(h => { const key = 'w_' + (cleanWord(h.name).split(/[^a-zäöüß]/)[0] ?? ''), name: HTMLInputElement = el('input', { type: 'text', value: h.name, maxLength: 20, autocomplete: 'off' as AutoFill, onchange: guard((): Promise<unknown> => put({ ...h, name: name.value })) });
      return el('li', {}, el('div', { className: 'pic' }, el('img', { src: `${__ASSETS__}/img/${h.figure}_cheer.avif`, alt: '', className: 'whole' })), h.id === GUEST.id ? el('div', {}, el('div', { className: 'word', textContent: GUEST.name }), el('div', { className: 'quiet', textContent: 'für Besuch, immer da' })) : el('label', {}, 'Name', name),
        el('p', { className: 'quiet wide', textContent: state(h) }), insight('Buchstaben', letterInsight(saves[h.id + '/abc']?.s ?? {})), insight('Zahlen', numberInsight(saves[h.id + '/zahlen']?.s ?? {})),
        group('Kind', select('Figur', h.figure, Object.entries(FIGURE), guard(v => put({ ...h, figure: v as Hero['figure'] }))),
          h.id !== GUEST.id ? birthday(h) : null, h.id !== GUEST.id && key.length > 3 ? voice(key, h.name) : null),
        group('Buchstaben', select('Wörter', String(h.difficulty ?? 'auto'), [['auto', 'wachsen mit'], ['1', 'nur leichte'], ['2', 'bis mittel'], ['3', 'alle']], guard(v => put({ ...h, difficulty: v === 'auto' ? v : (Number(v) as 1) }))),
          select('Beginnen bei', String(saves[h.id + '/abc']?.s.lvl ?? 0), PLACES.map((p, k) => [String(k), `${k + 1} ${p}`]), guard(v => begin(h, 'abc', Number(v))))),
        group('Zahlen', select('Zahlen bis', String(numbersOf(h).max), [['5', '5'], ['10', '10'], ['20', '20'], ['100', '100']], guard(v => put({ ...h, numbers: { ...numbersOf(h), max: Number(v) as 5 } }))),
          select('Rechenrahmen bis', String(numbersOf(h).abacus), [['10', '10'], ['20', '20'], ['100', '100']], guard(v => put({ ...h, numbers: { ...numbersOf(h), abacus: Number(v) as 10 | 20 | 100 } }))),
          select('Rechnen', numbersOf(h).minus ? '1' : '0', [['1', 'Plus und Minus'], ['0', 'nur Plus']], guard(v => put({ ...h, numbers: { ...numbersOf(h), minus: v === '1' } }))),
          select('Beginnen bei', String(saves[h.id + '/zahlen']?.s.lvl ?? 0), PLACES.map((p, k) => [String(k), `${k + 1} ${p}`]), guard(v => begin(h, 'zahlen', Number(v))))),
        group('Spielstand', el('button', { type: 'button', textContent: 'Spielstand zurücksetzen', disabled: state(h).startsWith('Noch'), onclick: guard(() => reset(h)) }),
          before.includes(h.id) ? el('button', { type: 'button', textContent: 'Letzten Stand zurückholen', onclick: guard(() => restore(h)) }) : null,
          h.id !== GUEST.id && config.heroes.length > 2 ? el('button', { type: 'button', textContent: 'Entfernen', onclick: guard(async () => { if (confirm(`${h.name} entfernen?`)) await save({ heroes: config.heroes.filter(x => x.id !== h.id) }, 'Entfernt'); }) }) : null)); })),
    el('p', {}, el('button', { type: 'button', disabled: config.heroes.length > 6, textContent: 'Kind hinzufügen', onclick: guard(() => save({ heroes: [...config.heroes.filter(h => h.id !== GUEST.id), { id: 'k' + Date.now().toString(36), name: 'Neues Kind', figure: 'girl' }, ...config.heroes.filter(h => h.id === GUEST.id)] })) })));
}

// ---- the script: everything that is spoken
let missing = true;
function script() {
  const groups: [string, string, [string, string][]][] = [
    ['Sätze', 'So, wie du mit dem Kind redest.', Object.entries(LINES)],
    ['Laute', 'Immer der Laut, nie der Name des Buchstabens.', [...[...ORDER].map((l): [string, string] => ['l_' + l, `${label(l)}: ${HOW[l]}`]), ACH]],
    ['Zahlen', 'Deutlich und ruhig.', Object.entries(NUMBER_WORDS).map(([k, t]) => [k, title(t)])],
    ['Sätze am Rechenrahmen', 'Kommen nur dort vor.', Object.entries(ABACUS_LINES)],
    ['Sätze im Zahlenspiel', 'Kommen nur dort vor.', Object.entries(NUMBER_LINES)],
    ['Zahlen 11 bis 100', 'Nur für den Rechenrahmen.', Object.entries(BIG_NUMBERS).map(([k, t]) => [k, title(t)])],
    ['Silben', 'Zusammengezogen und deutlich.', SYLLABLES.map(s => ['s_' + s, title(s)])],
    ['Wörter', 'Normal gesprochen.', [...new Set([...BUILTIN.map(b => b.w), ...config.words.filter(s => s.own).map(s => s.w), ...[...ORIGINAL].filter(k => k.startsWith('w_')).map(k => k.slice(2))])].map(w => ['w_' + w, title(w)])],
    ['Wörter gedehnt', 'Langsam, die Laute gehen ineinander über: „Mmmaaammmaaa“.', [...ORIGINAL].filter(k => k.startsWith('x_')).map(k => [k, title(k.slice(2)) + ', gedehnt'])],
  ];
  const all = groups.flatMap(g => g[2]), done = all.filter(([k]) => config.sounds[k]).length;
  main.replaceChildren(el('h2', { textContent: 'Selbst einsprechen' }),
    el('p', { textContent: `${done} von ${all.length} selbst aufgenommen. Was fehlt, spricht die bisherige Stimme weiter.` }),
    el('p', { className: 'quiet', textContent: 'Tippen, sprechen, noch einmal tippen. Stille am Anfang und Ende schneidet das Gerät weg, die Lautstärke gleicht es an.' }),
    el('div', { className: 'bar' }, el('button', { type: 'button', ariaPressed: String(missing), textContent: missing ? 'Auch fertige zeigen' : 'Nur offene zeigen', onclick: () => { missing = !missing; draw(); } })),
    ...groups.flatMap(([name, how, rows]) => [el('h2', { textContent: name }), el('p', { className: 'quiet', textContent: how }),
      el('details', { open: rows.length < 60 && name === 'Sätze' }, el('summary', { textContent: `${rows.length} Aufnahmen` }), el('ul', {}, ...rows.filter(([k]) => !missing || !config.sounds[k]).map(([k, text]) => el('li', { className: 'line' }, el('div', { textContent: text }), el('div', { className: 'tools' }, voice(k, text))))))]));
}

function draw() {
  const at = location.hash.slice(1) || 'woerter';
  document.querySelectorAll('nav a').forEach(a => (a.getAttribute('href') === '#' + at ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  const y = scrollY; (at === 'kinder' ? children : at === 'stimme' ? script : words)(); scrollTo(0, y);
}
addEventListener('hashchange', () => { if (document.body.classList.contains('locked')) return; draw(); scrollTo(0, 0); });
// a sum small children cannot do keeps them out; asked once per visit
function gate() {
  const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4), input = el('input', { type: 'text', inputMode: 'numeric', maxLength: 3, autocomplete: 'off' as AutoFill });
  document.body.classList.add('locked');
  return new Promise<void>(ok => { main.replaceChildren(el('form', { className: 'add lock', onsubmit: (e: Event) => { e.preventDefault(); if (input.value.trim() === String(a * b)) { sessionStorage.setItem('grown', '1'); note.textContent = ''; document.body.classList.remove('locked'); ok(); } else { input.value = ''; say('Das stimmt nicht ganz.', true); } } },
    el('h2', { textContent: 'Für Erwachsene' }), el('label', {}, `Wie viel ist ${a} × ${b}?`, input), el('button', { className: 'main', textContent: 'Weiter' }))); });
}
guard(async () => { if (!sessionStorage.getItem('grown')) await gate(); config = await call<Config>('/api/config', 'GET'); await load(); draw(); })();
