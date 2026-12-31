// What the parents see: what a child is sure of, what it practises, where it is stuck, and one idea for everyday life.
import { label, ORDER } from './words.ts';

type Save = Record<string, number>;
export interface Insight { sure: string[]; learning: string[]; stuck: string[]; tip: string }
export const SKILLS: Record<string, [string, string]> = {
  zaehlen: ['Mengen zählen', 'Beim Tischdecken zählen lassen: Wie viele Gabeln brauchen wir?'],
  vergleich: ['Mehr und weniger', 'Zwei Handvoll Nüsse zeigen: Wo sind mehr? Erst schätzen, dann nachzählen.'],
  blitz: ['Mengen auf einen Blick', 'Würfel werfen und die Augen sagen, ohne zu zählen.'],
  strahl: ['Zahlen auf der Linie finden', 'Auf dem Maßband zeigen lassen: Wo ist 47? Näher bei 40 oder bei 50?'],
  plus10: ['Plus bis 10', 'Zwei Häufchen Nüsse zusammenschieben und erst raten, dann zählen.'],
  minus10: ['Minus bis 10', 'Fünf Trauben hinlegen, zwei essen: Wie viele sind noch da?'],
  plus20: ['Plus bis 20', 'Finger von zwei Leuten nehmen: Zehn sind voll, wie viele kommen dazu?'],
  minus20: ['Minus bis 20', 'Vom vollen Eierkarton welche wegnehmen und den Rest sagen lassen.'],
  plus100: ['Plus bis 100', 'Mit Münzen legen: Zehner zu Zehnern, Einer zu Einern.'],
  minus100: ['Minus bis 100', 'Mit Zehnerstangen am Rechenrahmen wegschieben, dann erst rechnen.'],
  zerlegen: ['Zahlen zerlegen', 'Sieben Perlen in zwei Händen verstecken: In einer sind fünf, wie viele in der anderen?'],
  ueber: ['Rechnen über den Zehner', 'Zuerst bis zehn auffüllen, dann den Rest dazu: 8 und 2 ist 10, noch 3 ist 13.'],
  dreh: ['Zahlendreher (47 und 74)', 'Hausnummern vorlesen lassen und fragen: Wo stehen die Zehner?'],
};
/** The letter games beyond single letters. */
export const READING: Record<string, [string, string]> = {
  silben: ['Silben klatschen', 'Namen aus der Familie klatschen: The-re-sa, Pa-pa.'],
  hoeren: ['Wörter aus Lauten hören', 'Beim Essen lautieren: Reich mir bitte das B-r-o-t.'],
  auslaut: ['Laute am Wortende', 'Rätsel im Auto: Was hörst du ganz hinten bei Bus? Und bei Haus?'],
  reime: ['Reime', 'Beim Zähneputzen reimen: Maus, Haus … was noch?'],
  rutsche: ['Laute zusammenziehen', 'Zwei Laute lang sprechen und zusammenrutschen lassen: mmm-aaa, ma.'],
  lesen: ['Wörter lesen', 'Kurze Wörter auf Zettel schreiben und im Zimmer verstecken.'],
};
/** Sounds that can be held; the others are over in an instant and turn into "be" when stretched. */
const HELD = 'masolinefruwüyäößvjzαειχσ';
const rates = (s: Save, skills: Record<string, unknown>) => Object.keys(skills).map(k => ({ k, ok: s['ok:' + k] ?? 0, no: s['no:' + k] ?? 0 })).filter(x => x.ok + x.no > 0), share = (x: { ok: number; no: number }) => x.ok / (x.ok + x.no);
const good = (x: { ok: number; no: number }) => x.ok >= 6 && share(x) >= 0.85, bad = (x: { ok: number; no: number }) => x.no >= 3 && share(x) < 0.6;
/** Sure of a letter: five right choices of its own, on at least two days, and nothing open. */
export const sureOf = (s: Save, l: string) => (s['g:' + l] ?? 0) >= 5 && (s['days:' + l] ?? 0) >= 2 && !(s['due:' + l] ?? 0);
export function letterInsight(s: Save): Insight {
  const n = (l: string) => s['n:' + l] ?? 0, due = (l: string) => s['due:' + l] ?? 0, met = [...ORDER].filter(n);
  const mixed = Object.entries(s).filter(([k, v]) => /^mix:..$/u.test(k) && v >= 2).sort((a, b) => b[1] - a[1]).map(([k]) => [k[4]!, k[5]!] as const).filter(([a, b]) => due(a) || due(b));
  const pairs = [...new Set(mixed.map(p => [...p].sort().join('')))].slice(0, 3), stuck = [...pairs.map(p => `${label(p[0]!)} und ${label(p[1]!)} verwechselt`), ...met.filter(l => due(l) >= 2 && !pairs.some(p => p.includes(l))).map(l => `${label(l)} noch unsicher`)];
  const weak = pairs[0]?.[0] ?? met.find(l => due(l) >= 2);
  const more = rates(s, READING), name = (x: { k: string }) => READING[x.k]![0], slow = more.find(bad);
  return { sure: [...met.filter(l => sureOf(s, l)).map(l => label(l)), ...more.filter(good).map(name)], learning: [...met.filter(l => !sureOf(s, l) && due(l) < 2).map(l => label(l)), ...more.filter(x => !good(x) && !bad(x)).map(name)], stuck: [...stuck, ...more.filter(bad).map(name)],
    tip: weak ? `Unterwegs Dinge suchen, ${'ßχxyι'.includes(weak) ? `in denen ein ${label(weak, true)} steckt` : `die mit ${label(weak)} beginnen`}, und den Laut ${HELD.includes(weak) ? 'lang' : 'ganz kurz'} sprechen${HELD.includes(weak) ? '' : `, nicht „${label(weak, true)}e“`}.` : slow ? READING[slow.k]![1] : met.length ? 'Gemeinsam Wörter langsam sprechen und raten lassen: „M-a-m-a“, was ist das?' : '' };
}
export function numberInsight(s: Save): Insight {
  // With the things to count beside it a sum can be counted: "sure" means sure without the picture.
  const all = Object.fromEntries(Object.entries(SKILLS).flatMap(([k, v]) => (/^(plus|minus)/.test(k) || k === 'ueber' ? [[k, v], [k + 'bild', [v[0] + ' mit Bild', v[1]]]] : [[k, v]])) as [string, [string, string]][]);
  const rate = rates(s, all), name = (x: { k: string }) => all[x.k]![0], stuck = rate.filter(bad), sure = rate.filter(good);
  const numbers = Object.keys(s).filter(k => /^due:\d+$/.test(k) && s[k]! >= 2).map(k => k.slice(4)).slice(0, 5), worst = [...stuck].sort((a, b) => share(a) - share(b))[0] ?? rate.filter(x => !sure.includes(x)).at(-1);
  return { sure: sure.map(name), learning: rate.filter(x => !sure.includes(x) && !stuck.includes(x)).map(name), stuck: [...stuck.map(name), ...(numbers.length ? [`diese Zahlen: ${numbers.join(', ')}`] : [])], tip: worst ? all[worst.k]![1] : '' };
}
/** The counters behind `ok:` and `no:` fade, so that what a child could not do in spring does not follow it into autumn. */
export function count(s: Save, skill: string, ok: boolean): Save {
  const a = s['ok:' + skill] ?? 0, b = s['no:' + skill] ?? 0, fade = a + b >= 20 ? 0.9 : 1, r = (x: number) => Math.round(x * 10) / 10;
  return { ['ok:' + skill]: r(a * fade + (ok ? 1 : 0)), ['no:' + skill]: r(b * fade + (ok ? 0 : 1)) };
}
/** How often a kind of task should come: weak ones twice as often, sure ones half as often. */
export const weightOf = (s: Save, skill: string): number => { const x = { ok: s['ok:' + skill] ?? 0, no: s['no:' + skill] ?? 0 }; return x.no >= 2 && share(x) < 0.7 ? 2 : good(x) ? 0.5 : 1; };
/** One right choice of a letter or number of its own, without help. Days are counted, not games: what is still there tomorrow is known. */
export function right(s: Save, l: string, today: number): Save {
  const g = Math.min(99, (s['g:' + l] ?? 0) + 1), fresh = s['last:' + l] !== today;
  return { ['g:' + l]: g, ['due:' + l]: Math.max(0, (s['due:' + l] ?? 0) - 1), ...(fresh ? { ['last:' + l]: today, ['days:' + l]: (s['days:' + l] ?? 0) + 1 } : {}) };
}
/** Not seen for a while: after 1, 3, 7 and 14 days a letter is due again, however well it went. */
export const rusty = (s: Save, l: string, today: number): boolean => { const days = s['days:' + l] ?? 0; return days > 0 && today - (s['last:' + l] ?? today) >= [1, 3, 7, 14][Math.min(days, 4) - 1]!; };
