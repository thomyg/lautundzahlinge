// Letters, words and how hard a word is. Shared by the game, the parents' page and the server.

/** The order in which the letters appear in the game. The first sixteen are Mario's, the rest are ours (2026-12-31). */
export const ORDER = 'masolinefbhruwkptαdσgεzιüχjväößcyxq';
/** Two or three letters that make one sound are one Lautling. Inside the program each is a single Greek sign. */
export const TEAMS: Record<string, string> = { σ: 'sch', χ: 'ch', α: 'au', ε: 'ei', ι: 'ie' };
/** The word as its sounds: schuh is σuh, haus is hαs. */
export const sounds = (w: string): string => Object.entries(TEAMS).reduce((s, [sign, team]) => s.replaceAll(team, sign), w);
/** What stands on a card for a letter or a team, big or small. */
export const label = (l: string, low = false): string => { const t = TEAMS[l] ?? l; return low || l === 'ß' ? t : t[0]!.toUpperCase() + t.slice(1); };
/** How many letters live up to region k. Sixteen regions, never more than two new ones at a time; only the four rare ones at the very end share two places. */
const KNOWN = [3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 32, 35];
export const knownAt = (k: number): number => KNOWN[Math.max(0, Math.min(15, k))]!;

/** Sound almost alike: not side by side before the child knows both well. */
const CLOSE = ['bp', 'wf', 'td', 'gk', 'äe', 'zs', 'öü', 'jü', 'σχ', 'αε'];
/** Sound exactly alike: never side by side, the ear cannot tell them apart. */
const SAME = ['vf', 'ck', 'ßs', 'yü', 'ιi'];
const inPair = (pairs: string[], a: string, b: string) => pairs.some(p => p === a + b || p === b + a);
export const soundsClose = (a: string, b: string) => inPair(CLOSE, a, b);
export const soundsSame = (a: string, b: string) => inPair(SAME, a, b);

import { NUMBER_DEFAULT, type NumberSetting } from './numbers.ts';

export interface Word { w: string; beats: number; pic: string }
/** What the parents set for a word: their own one, or a change to one of ours. */
export interface WordSetting { w: string; beats?: number; level?: 1 | 2 | 3; photo?: string; off?: boolean; own?: boolean }
export type Figure = 'girl' | 'teal' | 'violet' | 'boy' | 'dad';
/** Always there, for visiting friends; cannot be removed. */
export const GUEST: Hero = { id: 'gast', name: 'Gast', figure: 'boy' };
export const withGuest = (heroes: Hero[]): Hero[] => [...heroes.filter(h => h.id !== GUEST.id), { ...GUEST, ...heroes.find(h => h.id === GUEST.id), name: GUEST.name }];
export interface Hero { id: string; name: string; figure: Figure; numbers?: NumberSetting; difficulty?: Config['difficulty']; birthday?: string }
export interface Config { heroes: Hero[]; words: WordSetting[]; difficulty: 'auto' | 1 | 2 | 3; sounds: Record<string, number> }

const SALAMI = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#c8352b" stroke="#6b1712" stroke-width="2.5"/><g fill="#ffe3d8"><circle cx="13" cy="13" r="2.6"/><circle cx="24" cy="10" r="2"/><circle cx="29" cy="19" r="2.8"/><circle cx="18" cy="21" r="2.2"/><circle cx="11" cy="25" r="2"/><circle cx="24" cy="29" r="2.6"/></g></svg>';
const IGLU = '<svg viewBox="0 0 40 40"><path d="M4 32a16 17 0 0 1 32 0z" fill="#e4f5ff" stroke="#3a6f99" stroke-width="2" stroke-linejoin="round"/><path d="M7 23h26M12 17.5h16M20 15v8M13 23v9M28 23v9M16 17.5V23M25 17.5V23" stroke="#3a6f99" stroke-width="1.3" fill="none"/><path d="M15 32a5 7 0 0 1 10 0z" fill="#27496b"/></svg>';

const table = `mama 2 👩|papa 2 👨|oma 2 👵|opa 2 👴|lama 2 🦙|limo 2 🥤|salami 3 *|ananas 3 🍍|sofa 2 🛋️|nase 2 👃|banane 3 🍌|rose 2 🌹|esel 2 🫏|uhu 2 🦉|ufo 2 🛸|bus 1 🚌|ball 1 ⚽|baum 1 🌳|nuss 1 🥜|melone 3 🍉|sonne 2 ☀️|affe 2 🐵|maus 1 🐭|blume 2 🌷|boot 1 🚤|hase 2 🐰|hose 2 👖|haus 1 🏠|wal 1 🐋|wolke 2 ☁️|wurm 1 🪱|katze 2 🐱|kuh 1 🐄|kamel 2 🐫|kino 2 🎬|pilz 1 🍄|pizza 2 🍕|pinguin 3 🐧|hund 1 🐶|hut 1 🎩|mond 1 🌙|apfel 2 🍎|salat 2 🥗|ohr 1 👂|löwe 2 🦁|lampe 2 💡|igel 2 🦔|iglu 2 *|nest 1 🪺|nudel 2 🍝|elefant 3 🐘|erdbeere 3 🍓|fisch 1 🐟|feuer 2 🔥|frosch 1 🐸|fuchs 1 🦊|rakete 3 🚀|roboter 3 🤖|uhr 1 ⏰|mund 1 👄|schuh 1 👟|tatze 2 🐾|socke 2 🧦|glocke 2 🔔|tanne 2 🎄|pfanne 2 🍳|tiger 2 🐯|tasse 2 ☕|tomate 3 🍅|dino 2 🦕|delfin 2 🐬|dose 2 🥫|gabel 2 🍴|gurke 2 🥒|gitarre 3 🎸|geist 1 👻|zebra 2 🦓|zahn 1 🦷|zitrone 3 🍋|zug 1 🚂|äpfel 2 🍏|ärztin 2 👩‍⚕️|öl 1 🛢️|überraschung 4 🎁|jacke 2 🧥|jojo 2 🪀|jaguar 3 🐆|vogel 2 🐦|vier 1 4️⃣|computer 3 💻|clown 1 🤡|qualle 2 🪼|quadrat 2 🟦|auto 2 🚗|tor 1 🥅|ente 2 🦆|insel 2 🏝️|bär 1 🐻|tür 1 🚪|käse 2 🧀|taxi 2 🚕|hexe 2 🧙‍♀️|fuß 1 🦶|kopf 1 👤|topf 1 🍲|hand 1 ✋|strand 1 🏖️|stein 1 🪨|schwein 1 🐷|bein 1 🦵|ziege 2 🐐|fliege 2 🪰|fest 1 🎉|kanne 2 🫖|schere 2 ✂️|beere 2 🫐|eis 1 🍦|reis 1 🍚|buch 1 📖|milch 1 🥛|drache 2 🐉|koch 1 👨‍🍳`;
export const BUILTIN: Word[] = table.split('|').map(row => {
  const [w, beats, pic] = row.split(' ') as [string, string, string];
  return { w, beats: Number(beats), pic: w === 'salami' ? SALAMI : w === 'iglu' ? IGLU : pic };
});

export const cleanWord = (text: string) => text.normalize('NFC').toLowerCase().trim();
export const validWord = (w: string) => /^[a-zäöüß]{2,14}$/.test(w);

// Spellings that sound different from their letters (jacke, vier with its v is fine, but Hund ends in a t, Fuchs has a k):
// sounded out they come out wrong, so such words are only heard, never built or read.
const CLUSTER = /ck|chs|eu|ey|äu|ng|nk|qu|ph|tz|th|dt|ow|tion|y|^s[tp]|^ch|^c|^v[aeu]|[bdg]$/;
export const canSpell = (w: string) => sounds(w).length <= 8 && !CLUSTER.test(w);

const vowel = (c: string | undefined) => !!c && 'aeiouäöüαει'.includes(c);
/** Letters that make no sound of their own: the second of a double one, and the h that only stretches a vowel. */
export const isMute = (w: string, i: number) => i > 0 && (w[i] === w[i - 1] || (w[i] === 'h' && vowel(w[i - 1]) && !vowel(w[i + 1])));

/** The letter whose sound the word begins with, or null when it begins with something no single letter stands for. */
export const startLetter = (w: string): string | null =>
  /^(ch|s[tp]|pf|eu|äu|x|y|ß)|^v[aeu]/.test(w) ? null : sounds(w)[0]!;

/** 1 short and simple, 2 middle, 3 long or with two consonants in a row. */
export function levelOf(word: string): 1 | 2 | 3 {
  const w = sounds(word);
  const consonants = [...w].some((c, i) => i > 0 && !vowel(c) && !vowel(w[i - 1]) && !isMute(w, i));
  return Math.min(3, (w.length <= 4 ? 1 : w.length <= 6 ? 2 : 3) + (consonants ? 1 : 0)) as 1 | 2 | 3;
}

/** A first guess at the syllables of a new word; the parents can correct it. */
export const guessBeats = (w: string) => Math.max(1, (w.match(/au|ei|eu|äu|ie|aa|ee|oo|[aeiouäöüy]/g) ?? []).length);

export interface PlayWord extends Required<Omit<Word, 'pic'>> { pic: string; photo?: string; level: 1 | 2 | 3; own: boolean }
/** Our words with the parents' changes on top, plus their own. A word of their own without a photo has no picture and stays out. */
export function mergeWords(settings: WordSetting[]): PlayWord[] {
  const set = new Map(settings.map(s => [s.w, s])), out: PlayWord[] = [];
  for (const b of BUILTIN) {
    const s = set.get(b.w); set.delete(b.w);
    if (!s?.off) out.push({ ...b, beats: s?.beats ?? b.beats, level: s?.level ?? levelOf(b.w), own: !!s?.photo, ...(s?.photo ? { photo: s.photo } : {}) });
  }
  for (const s of set.values()) if (!s.off && s.photo) out.push({ w: s.w, beats: s.beats ?? guessBeats(s.w), pic: '', photo: s.photo, level: s.level ?? levelOf(s.w), own: true });
  return out;
}

/** The hardest level that may come up in region k. */
export const levelCap = (difficulty: Config['difficulty'], k: number): 1 | 2 | 3 => (difficulty !== 'auto' ? difficulty : k < 4 ? 1 : k < 10 ? 2 : 3);

/**
 * Words the child can build or read with these letters. Never harder than the cap, unless too few are left:
 * then the next harder level fills up, so that a gate always has a word.
 */
export function readable(words: PlayWord[], letters: string[], cap: number, atLeast = 1): PlayWord[] {
  const can = words.filter(p => canSpell(p.w) && [...sounds(p.w)].every(c => letters.includes(c)));
  for (let l = cap; l < 3; l++) { const some = can.filter(p => p.level <= l); if (some.length >= atLeast) return some; }
  return can;
}

/** Picks at random: words with the family's own photo three times as often, those already played less often. */
export function draw(words: PlayWord[], played: (w: string) => number, random = Math.random): PlayWord | undefined {
  const weight = (p: PlayWord) => (p.own ? 3 : 1) / (1 + 2 * played(p.w));
  let r = random() * words.reduce((sum, p) => sum + weight(p), 0);
  return words.find(p => (r -= weight(p)) < 0) ?? words.at(-1);
}

export const DEFAULTS: Config = { difficulty: 'auto', words: [], sounds: {}, heroes: [
  { id: 'kind1', name: 'Kind 1', figure: 'teal' }, { id: 'kind2', name: 'Kind 2', figure: 'violet' }, GUEST] };

/** Syllables that hatch from the eggs; each needs a recording s_<syllable>. */
export const SYLLABLES = 'ma mi mo la li lo sa so na ne no fa fe ba be bo ra ro ru nu am im an in ha hu wa wo ka ko ku pa pi po ta to tu da do du ga gu zu ja'.split(' ');

export const numbersOf = (h: Hero): NumberSetting => ({ ...NUMBER_DEFAULT, ...h.numbers });

/** Words that rhyme. */
export const RHYMES = ['nase hase', 'rose hose dose', 'maus haus', 'hund mund', 'kuh schuh', 'katze tatze', 'socke glocke', 'tanne pfanne kanne', 'kopf topf', 'hand strand', 'stein schwein bein', 'ziege fliege', 'nest fest', 'nuss bus', 'schere beere', 'eis reis'].map(g => g.split(' '));
/** How a word sounds from its last stressed vowel on; the same sound means it rhymes, whatever the spelling. */
export function rhymeOf(w: string): string {
  const plain = w.replace(/([aeiouäöü])h(?![aeiouäöü])/g, '$1').replace(/tz/g, 'z').replace(/ck/g, 'k').replace(/ß/g, 's').replace(/ph/g, 'f').replace(/(.)\1/g, '$1').replace(/[d]$/, 't').replace(/g$/, 'k').replace(/b$/, 'p');
  return plain.match(/(?:[aeiouäöü]+)[^aeiouäöü]+e[lnrs]?$/)?.[0] ?? plain.match(/[aeiouäöü]+[^aeiouäöü]*$/)?.[0] ?? plain;
}

/** Our words cut into syllables, for the drum: Ba-na-ne. */
const CUTS = 'ma-ma pa-pa o-ma o-pa la-ma li-mo sa-la-mi a-na-nas so-fa na-se ba-na-ne ro-se e-sel u-hu u-fo me-lo-ne son-ne af-fe blu-me ha-se ho-se wol-ke kat-ze ka-mel ki-no piz-za pin-gu-in ap-fel sa-lat lö-we lam-pe i-gel ig-lu nu-del e-le-fant erd-bee-re feu-er ra-ke-te ro-bo-ter tat-ze so-cke glo-cke tan-ne pfan-ne ti-ger tas-se to-ma-te di-no del-fin do-se ga-bel gur-ke gi-tar-re ze-bra zi-tro-ne äp-fel ärz-tin ja-cke jo-jo ja-gu-ar vo-gel com-pu-ter qual-le qua-drat au-to en-te in-sel kä-se ta-xi he-xe zie-ge flie-ge kan-ne sche-re bee-re dra-che'.split(' ');
export const cut = (w: string): string[] | null => CUTS.find(c => c.replaceAll('-', '') === w)?.split('-') ?? null;
/** Pictures that make a child read to the end: alike at the start, at the end and in length. */
export const lookAlike = (a: string, b: string): number => { const x = sounds(a), y = sounds(b); return (x[0] === y[0] ? 2 : 0) + (x.at(-1) === y.at(-1) ? 1 : 0) + (x.slice(-2) === y.slice(-2) ? 2 : 0) - Math.abs(x.length - y.length); };
/** The sixteen places on the way. */
export const PLACES = [
  "Wiese",
  "Wald",
  "Strand",
  "Schnee",
  "Vulkan",
  "Schloss",
  "Kristalle",
  "Süßigkeiten",
  "Dschungel",
  "Wolken",
  "Mond",
  "Drachenberg",
  "Meer",
  "Ritterburg",
  "Pilzwald",
  "Steinriese",
];
/** The sound of the i-th letter of a word. The ch is soft in Milch and rough in Buch. */
export const soundAt = (code: string, i: number): string => 'l_' + code[i] + (code[i] === 'χ' && 'aouα'.includes(code[i - 1] ?? '-') ? 'a' : '');
