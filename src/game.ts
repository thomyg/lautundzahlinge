// @ts-nocheck
// The game itself: a port of "Lautlinge" by Mario Zechner (2026-12-30), kept close to his code so that it stays comparable.
// Ours: words, letters and difficulty (words.ts), heroes, photos and recordings from the parents' page, one save per child.
import { openAbacus } from "./abacus.ts";
import { birthdayNow, openCake } from "./cake.ts";
import { LENS, openHunt } from "./hunt.ts";
import { count as tally, right as settled, rusty, weightOf } from "./insight.ts";
import { openDuo } from "./duo.ts";
import { forEars, openEar } from "./ear.ts";
import { openPup } from "./pup.ts";
import { openLine } from "./line.ts";
import { openLetter } from "./letter.ts";
import { LINES } from "./lines.ts";
import { openLook } from "./look.ts";
import { openSlide } from "./slide.ts";
import { openTwist } from "./twist.ts";
import { bigNumbers, dots, makeGap, makeRow, makeTask, nearBig, needAt, numberOrder, numbersAt, pile, soundOf, spoken, taskPile, randomThing, related, skillOf, swapped, tokens, topAt, way } from "./numbers.ts";
import { ORDER as LETTERS, numbersOf, SYLLABLES, canSpell, cut, draw, label, PLACES, lookAlike, sounds, TEAMS, isMute, knownAt, levelCap, mergeWords, readable, RHYMES as RHYME_GROUPS, rhymeOf, soundAt, soundsClose, soundsSame, startLetter, DEFAULTS } from "./words.ts";

const ASSETS = __ASSETS__, IMAGES = __IMAGES__, SOUNDS = __SOUNDS__; // written by the build
const CONFIG = { ...DEFAULTS, ...(await fetch("/api/config").then((r) => (r.ok ? r.json() : {})).catch(() => ({}))) };
// Whoever asked the device for less movement gets short, straight ways: no turning, no hopping about, no flashes.
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (calm) {
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (frames, o) {
    const plain = (Array.isArray(frames) ? frames : [frames]).map((f) => ({ ...f, ...(f.transform ? { transform: f.transform.replace(/ ?rotate\([^)]*\)/g, "") || "none" } : {}), ...(f.rotate ? { rotate: "0deg" } : {}) })),
      opt = typeof o === "number" ? { duration: o } : o;
    return animate.call(this, plain, { ...opt, iterations: 1, delay: 0, duration: this.matches(".balloon, .rhoop") ? opt.duration : Math.min(260, opt.duration) });
  };
}
const $ = (s) => document.querySelector(s),
  src = (n) => `${ASSETS}/img/${TEAMS[n] ? "team_" + TEAMS[n] : n}.avif`; 

// ---- who plays: chosen on the start screen, remembered on this device; a link ending in #held=<id> chooses too.
// ---- letters or numbers: chosen on the start screen, changed in the world. What follows from it hangs on NUM and ORDER.
let NUM = false,
  ORDER = [...LETTERS];
const FIGURES = ["boy", "girl", "teal", "violet", "dad"];
const HEROES = CONFIG.heroes.length ? CONFIG.heroes : DEFAULTS.heroes;
const HELD = "lautlinge-held";
for (const h of HEROES) if (h.id === "gast") h.figure = localStorage.getItem("lautlinge-gastfigur") || h.figure;
let held = HEROES[0];
try {
  held = HEROES.find((h) => h.id === localStorage.getItem(HELD)) || held;
} catch {}
const numSet = () => numbersOf(held);
const knownCount = (k) => (NUM ? numbersAt(k, numSet().max) : knownAt(k));
const heldName = () => held.name.toLowerCase().split(/[^a-zäöüß]/)[0];
const look_ = (n) => `${held.figure}_${n}`,
  heroPic = (h = held) => `<img class="photo" style="object-position:50% 0" src="${src(h.figure + "_cheer")}">`;
const INFO = {
  w: { c: "#ee6f9a", cx: 17, cy: 6 },
  k: { c: "#5d626e", cx: 42, cy: 5 },
  p: { c: "#e5322d", cx: 38, cy: 7 },
  h: { c: "#c98a5c", cx: 50, cy: 42 },
  m: { c: "#2f9bff", cx: 50, cy: 20 },
  a: { c: "#ff5a36", cx: 50, cy: 7 },
  s: { c: "#58c322", cx: 72, cy: 4 },
  o: { c: "#a24be0", cx: 50, cy: 7 },
  l: { c: "#ffc933", cx: 33, cy: 9 },
  i: { c: "#1fc3b4", cx: 50, cy: 5 },
  n: { c: "#7d8a99", cx: 44, cy: 8 },
  e: { c: "#6bb8f5", cx: 44, cy: 4 },
  f: { c: "#ff8a2b", cx: 42, cy: 9 },
  b: { c: "#a8652f", cx: 44, cy: 6 },
  r: { c: "#d8323c", cx: 50, cy: 13 },
  u: { c: "#2f7d4a", cx: 50, cy: 55 },
  t: { c: "#f28a1e", cx: 50, cy: 3 },
  d: { c: "#4fb83d", cx: 25, cy: 4 },
  g: { c: "#8fa3b8", cx: 62, cy: 3 },
  z: { c: "#3a3f4a", cx: 32, cy: 5 },
  ä: { c: "#9c5a32", cx: 52, cy: 17 },
  ö: { c: "#eab320", cx: 46, cy: 14 },
  ü: { c: "#1fb7b0", cx: 50, cy: 72 },
  j: { c: "#d9a22b", cx: 68, cy: 4 },
  v: { c: "#3f8be0", cx: 52, cy: 25 },
  c: { c: "#3fae5a", cx: 75, cy: 4 },
  ß: { c: "#ef6fa8", cx: 40, cy: 5 },
  x: { c: "#dc4a2f", cx: 50, cy: 9 },
  y: { c: "#7d5636", cx: 50, cy: 22 },
  q: { c: "#8a5be0", cx: 47, cy: 2 },
  α: { c: "#d85a2a", cx: 30, cy: 12 },
  ε: { c: "#5b9fe0", cx: 28, cy: 14 },
  ι: { c: "#20b3a5", cx: 68, cy: 14 },
  σ: { c: "#4fae3a", cx: 80, cy: 12 },
  χ: { c: "#8a9a3a", cx: 72, cy: 8 },
  0: { c: "#4aa8e0", cx: 50, cy: 3 },
  1: { c: "#e0b020", cx: 40, cy: 7 },
  2: { c: "#7f93ab", cx: 35, cy: 4 },
  3: { c: "#e8772a", cx: 30, cy: 10 },
  4: { c: "#4fae3c", cx: 72, cy: 3 },
  5: { c: "#8f63c9", cx: 36, cy: 3 },
  6: { c: "#58a03a", cx: 26, cy: 14 },
  7: { c: "#ec6f9f", cx: 62, cy: 3 },
  8: { c: "#d9a514", cx: 50, cy: 9 },
  9: { c: "#d43c34", cx: 48, cy: 3 },
  10: { c: "#3f7fd0", cx: 65, cy: 6 },
};
// ---- words: ours, changed and extended on the parents' page. A photo from there replaces the drawn picture.
const PLAYWORDS = mergeWords(CONFIG.words),
  WORD = Object.fromEntries(PLAYWORDS.map((p) => [p.w, p])),
  photo = (p) => `/data/photo/${p.photo}`,
  PICS = Object.fromEntries(PLAYWORDS.map((p) => [p.w, p.photo ? `<img class="photo" src="${photo(p)}">` : p.pic])),
  ANYPIC = PICS,
  BEATS = Object.fromEntries(PLAYWORDS.map((p) => [p.w, p.beats]));
// the fight's words: spoken, shown as a picture, thrown at by the letter they start with
const START_WORDS = {};
for (const p of PLAYWORDS) {
  const l = startLetter(p.w);
  if (l) (START_WORDS[l] ??= []).push([p.w, PICS[p.w]]);
}

// what a number is asked for with: things to count or a sum. The same shape as a word: how it is spoken, how it looks.
const helped = () => lvl() !== 13 && lvl() !== 15; // whenever something new begins; // later the sum stands alone and the things to count come only after a mistake
const puzzle = (L, op) => puzzleOf(makeTask(+L, lvl(), numSet(), { op, weight }));
function puzzleOf(t) {
  const what = randomThing();
  if (!t.op) return [spoken(t), pile(t.result, what, { square: true }), skillOf(t)];
  // once a kind of sum goes well with its picture, it comes without one now and then; after a mistake the picture is back
  const shown = helped() && !(num("ok:" + skillOf(t) + "bild") >= 4 && Math.random() < 0.5);
  return [spoken(t), `<span class="sum${shown ? "" : " bare"}${tokens(t).join("").length > 4 ? " long" : ""}${tokens(t).join("").length > 6 ? " longest" : ""}"><b>${t.a} ${t.op} ${t.b}</b>${taskPile(t, what)}</span>`, skillOf(t), way(t), t, shown];
}
const dayNo = () => Math.floor(Date.now() / 864e5);
const right = (L) => save(settled(S, L, dayNo())); // chosen alone and at once
// what a first answer says about a skill; the parents see it, and the games choose by it
const mark = (skill, ok, shown = false) => {
  if (!skill) return;
  const need = NUM && needAt(lvl(), numSet().max), here = need && need.test(skill), k = lvl();
  if (need && /^(plus|minus|ueber)/.test(skill)) save({ ["tried:" + k]: num("tried:" + k) + 1 });
  save({ ...tally(S, skill + (shown && /^(plus|minus|ueber)/.test(skill) ? "bild" : ""), ok), ...(here ? { ["here:" + k]: num("here:" + k) + 1, ["hereok:" + k]: num("hereok:" + k) + (ok ? 1 : 0) } : {}) });
};
// Beyond ten there is nobody left to catch: the gate waits until the sums of its place go well, four in six, but never for ever.
const sumsOpen = () => NUM && needAt(lvl(), numSet().max) && !(num("tried:" + lvl()) >= 14 || num("here:" + lvl()) >= 10 || (num("hereok:" + lvl()) >= 4 && num("hereok:" + lvl()) >= num("here:" + lvl()) * 0.65));
const help = (e) => e.querySelector(".bare")?.classList.remove("bare");
const weight = (skill) => weightOf(S, skill);
const starts = (L, op) => (NUM ? [puzzle(L, op)] : START_WORDS[L]); // everything that can stand for this letter or number
const W_ = (w) => (Array.isArray(w) ? w : ["w_" + w]); // how it is spoken
const wellKnown = () => {
  const all = known().filter((L) => n(L) && (NUM || START_WORDS[L])),
    late = NUM && lvl() >= 6 ? all.filter((L) => big(L) || (lvl() < 9 && +L > 2)) : [];
  return late.length >= 6 ? late : all;
};

// ---- the gate's word: drawn at random from what the child can already build, his own name once its letters are there
const cap = () => levelCap(held.difficulty ?? CONFIG.difficulty, lvl());
const count = (w) => num("word:" + w);
const nameGate = () => {
  const w = sounds(heldName());
  if (w.length < 2 || w.length > 9) return -1;
  for (let k = 1; k < NR - 1; k++) if (k !== 5 && k !== 11 && [...w].every((c) => LETTERS.slice(0, knownAt(k)).includes(c))) return k;
  return -1;
};
let lastGate = "";
function gateWord(k) {
  if (NUM) {
    if (k < 3) return { w: known(), pic: "" }; // counting up, from one to the highest known
    if (k >= 4 && numSet().max >= 10 && Math.random() < 0.35) {
      const t = makeGap(numSet().max >= 20 ? k : Math.min(k, 9));
      return { w: [String(t.a), "+", String(t.b), "=", String(t.result)], gap: 2, say: [soundOf(String(t.a)), "l_plus", "v_howmuch", "l_gleich", soundOf(String(t.result))], pic: t.result > 10 ? taskPile({ ...t, a: t.a, op: "", b: 0, result: t.a }, "🔴") : dots(t.a), skill: "zerlegen" };
    }
    const L = pick((bigPool.length ? bigPool : known().filter((x) => +x > 1)).filter((x) => x !== lastGate)),
      t = makeTask(+L, k, numSet(), { sum: true, weight });
    lastGate = L;
    return t.op ? { w: [...tokens(t), "=", L], gap: tokens(t).length + 1, pic: taskPile(t, randomThing()), skill: skillOf(t), way: way(t) } : { w: known(), pic: "" };
  }
  if (k === nameGate()) return { w: heldName(), pic: heroPic(), name: true };
  const all = readable(PLAYWORDS, known(), cap(), 3),
    p = draw(all.length > 1 ? all.filter((x) => x.w !== lastGate) : all, count) ?? { w: "mama", pic: "👩" };
  lastGate = p.w;
  return { w: p.w, pic: PICS[p.w] ?? p.pic, photo: p.photo && photo(p) };
}
const NEED = 5; // catches that wake the gate

// ---- saved state: in this browser. A link ending in #save=… brings a save along (parents' page: copy it there).
let testing = false;
// Every child has a save of its own (in the original all heroes shared one).
let STORE, S; // STORE is "lautlinge-test" while playtesting: the child's save is never touched then
function loadSave() {
  STORE = "lautlinge:" + held.id + (NUM ? ":zahlen" : "");
  S = readSave(STORE);
  if (NUM) S = { ...S, ...shared(readSave("lautlinge:" + held.id)) };
}
function readSave(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}
// ---- the saves also live on the server (2026-12-31): a new phone or Safari's clean-up must not cost a child its friends.
// Each save carries the time of its last change; the newest one wins. Without a network the game goes on and catches up later.
const stamp = (key) => Number(localStorage.getItem(key + "#t")) || 0;
const remote = (key) => { const [, id, mode] = key.split(":"); return `/api/save/${id}/${mode ?? "abc"}`; };
const pushing = {};
function push(key, soon = 1500) {
  clearTimeout(pushing[key]);
  pushing[key] = setTimeout(() => {
    delete pushing[key];
    fetch(remote(key), { method: "PUT", keepalive: true, body: JSON.stringify({ t: stamp(key), s: readSave(key) }) }).catch(() => {});
  }, soon);
}
function touch(key) {
  localStorage.setItem(key + "#t", String(Date.now()));
  push(key);
}
addEventListener("pagehide", () => Object.keys(pushing).forEach((k) => push(k, 0)));
const progress = (o) => Object.entries(o).reduce((a, [k, v]) => a + (/^n:/.test(k) ? Math.min(3, v) : k === "lvl" || k === "ab:stage" ? v * 5 : 0), 0);
async function pullSaves() {
  const all = await fetch("/api/saves", { signal: AbortSignal.timeout(2500) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (!all) return;
  for (const h of HEROES)
    for (const mode of ["", ":zahlen"]) {
      const key = "lautlinge:" + h.id + mode, there = all[h.id + "/" + (mode ? "zahlen" : "abc")], here = readSave(key), t = stamp(key);
      // a save from before this existed has no time: then the further one wins
      if (there && (t ? there.t > t : progress(there.s) >= progress(here))) {
        localStorage.setItem(key, JSON.stringify(there.s));
        localStorage.setItem(key + "#t", String(there.t));
      } else if (Object.keys(here).length && (!there || t !== there.t)) t ? push(key, 0) : touch(key);
    }
}
// Coins and the tree house belong to the child, not to letters or numbers. They live in the letters' save.
const SHARED = /^(coins$|pal$|did:house$|h:|hx:|hy:|win:|gift:)/;
const shared = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => SHARED.test(k)));
function setMode(num) {
  NUM = num;
  document.body.classList.toggle("num", num);
  ORDER = num ? numberOrder(numSet().max) : [...LETTERS];
  loadSave();
  rollBig();
  $("#dexb").innerHTML = `<img src="${src(num ? "3" : "m")}">`;
  $("#dexb").ariaLabel = num ? "Meine Zahlinge" : "Meine Lautlinge";
}
const packSave = () => btoa(unescape(encodeURIComponent(JSON.stringify(NUM ? { ...S, zahlen: 1 } : S)))).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
const unpackSave = (t) => {
  try {
    const o = JSON.parse(decodeURIComponent(escape(atob(t.replaceAll("-", "+").replaceAll("_", "/")))));
    return Object.fromEntries(Object.entries(o).filter(([k, v]) => /^[\p{L}\w:]{1,24}$/u.test(k) && Number.isFinite(v)));
  } catch {
    return null;
  }
};
const num = (k) => Number(S[k]) || 0;
function save(o) {
  S = { ...S, ...o };
  try {
    localStorage.setItem(STORE, JSON.stringify(S));
    if (!testing) touch(STORE);
    if (NUM && !testing && Object.keys(o).some((k) => SHARED.test(k))) {
      const home = "lautlinge:" + held.id;
      localStorage.setItem(home, JSON.stringify({ ...readSave(home), ...shared(S) }));
      touch(home);
    }
  } catch (e) {
    console.warn(e);
  }
}
const lvl = () => {
    const l = Math.min(NR - 1, num("lvl"));
    return l === 5 && num("king") ? 6 : l === 11 && num("dragon") ? 12 : l;
  },
  // the last gem waits until the newest letters or numbers have been caught twice: the gate asks for what is known
  charge = () => Math.min(fresh().every((L) => n(L) >= 2 && (num("g:" + L) > 0 || n(L) >= 4)) && !sumsOpen() ? NEED : NEED - 1, num("charge")),
  n = (L) => (big(L) ? 3 : num("n:" + L)),
  evo = (L) => n(L) >= 3;
// above ten nothing is caught any more: these numbers are built from the ten friends and change with every visit
const big = (L) => NUM && +L > 10;
let bigPool = [];
const rollBig = () => {
  if (!NUM) return (bigPool = []);
  const top = topAt(lvl(), numSet().max),
    weak = Object.keys(S).filter((k) => /^due:\d\d+$/.test(k) && num(k) && +k.slice(4) > 10 && +k.slice(4) <= top).map((k) => k.slice(4)).slice(0, 4);
  bigPool = [...new Set([...weak, ...bigNumbers(lvl(), numSet().max)])];
};
const fresh = () => ORDER.slice(lvl() ? knownCount(lvl() - 1) : 0, knownCount(lvl()));
const known = () => [...ORDER.slice(0, knownCount(lvl())), ...bigPool];
const twins = (a, b) => soundsSame(a, b) || (soundsClose(a, b) && !(evo(a) && evo(b)));
const pick = (a) => a[(Math.random() * a.length) | 0],
  shuffle = (a) => {
    a = [...a];
    for (let i = a.length; i > 1;) {
      const j = (Math.random() * i--) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

// ---- sound
let ac,
  buf = {},
  cur,
  vid = 0,
  wake = 0;
// the files come down as soon as the page opens; only decoding needs the first tap
const RAW = Promise.all(
  [...new Set([...SOUNDS, ...Object.keys(CONFIG.sounds)])].map((k) =>
    fetch(CONFIG.sounds[k] ? `/data/sound/${encodeURIComponent(k)}.mp3?v=${CONFIG.sounds[k]}` : `${ASSETS}/sound/${encodeURIComponent(k)}.mp3`)
      .then((r) => {
        if (!r.ok) throw Error(r.status);
        return r.arrayBuffer();
      })
      .then((b) => [k, b])
      .catch((e) => {
        console.error("sound " + k, e);
        return null;
      }),
  ),
);
for (const k of IMAGES) {
  const i = new Image();
  i.src = src(k);
}
// Five hundred sounds unpacked at once would take about a hundred megabytes, too much for a phone (2026-12-31):
// buf holds them as they came, and only the last ones used stay unpacked.
const unpacked = new Map();
async function soundFor(k) {
  let b = unpacked.get(k);
  if (b) unpacked.delete(k);
  else
    b = await new Promise((r) => ac.decodeAudioData(buf[k].slice(0), r, () => (console.error("decode " + k), r(null))));
  if (b) unpacked.set(k, b);
  if (unpacked.size > 60) unpacked.delete(unpacked.keys().next().value);
  return b;
}
async function initAudio() {
  // Without this the iPhone's mute switch silences Web Audio altogether: the original is mute there (2026-12-31).
  if (navigator.audioSession) navigator.audioSession.type = "playback";
  ac = new (window.AudioContext || webkitAudioContext)();
  ac.resume();
  for (const x of await RAW) if (x) buf[x[0]] = x[1];
}
// iOS interrupts the sound on a call or a locked screen and gives it back only after a touch
for (const t of ["touchend", "click"]) addEventListener(t, () => ac && ac.state !== "running" && !document.hidden && ac.resume(), true);
// a word nobody has recorded yet: the device's own German voice says it
function deviceVoice(text) {
  return new Promise((done) => {
    if (!window.speechSynthesis) return done();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "de-DE";
    u.rate = 0.85;
    u.onend = u.onerror = done;
    setTimeout(done, 4000);
    speechSynthesis.speak(u);
  });
}
function hush() {
  vid++;
  window.speechSynthesis?.cancel();
  if (cur) {
    try {
      cur.stop();
    } catch {}
    cur = null;
  }
}
async function speak(keys) {
  hush();
  const me = vid;
  for (let k of keys.flat()) {
    if (NUM && buf[k + "_n"]) k += "_n"; // the number game has its own words for some lines
    if (typeof k === "number") {
      await new Promise((r) => setTimeout(r, k));
      if (me !== vid) return false;
      continue;
    }
    if (!buf[k]) {
      if (/^[wl]_\d+$/.test(k) || k.startsWith("w_")) {
        await deviceVoice(k.slice(2));
        if (me !== vid) return false;
      }
      continue;
    }
    const sound = await soundFor(k);
    if (me !== vid) return false;
    if (!sound) continue;
    const s = ac.createBufferSource();
    s.buffer = sound;
    s.connect(ac.destination);
    cur = s;
    s.start();
    if (k[1] === "_" && k[0] === "l") wave();
    await new Promise((r) => setTimeout(r, sound.duration * 1000 + 90));
    if (me !== vid) return false;
  }
  return true;
}
// a line with the hero's name in it, or without the name when it isn't recorded
const praise = (k) => ["w_" + heldName(), 150, k + "_any"];
function tone(f, t = 0, d = 0.12, type = "triangle", g = 0.12, to) {
  if (!ac) return;
  const o = ac.createOscillator(),
    v = ac.createGain(),
    a = ac.currentTime + t;
  o.type = type;
  o.frequency.setValueAtTime(f, a);
  if (to) o.frequency.exponentialRampToValueAtTime(to, a + d);
  v.gain.setValueAtTime(g, a);
  v.gain.exponentialRampToValueAtTime(0.001, a + d);
  o.connect(v).connect(ac.destination);
  o.start(a);
  o.stop(a + d);
}
const sfx = {
  right: () => {
    tone(784, 0, 0.12, "triangle", 0.14);
    tone(1175, 0.09, 0.3, "triangle", 0.14);
  },
  ask: () => {
    tone(440, 0, 0.12, "sine", 0.1);
    tone(587, 0.12, 0.2, "sine", 0.1);
  },
  coin: () => {
    tone(988, 0, 0.08, "square", 0.05);
    tone(1319, 0.07, 0.2, "square", 0.05);
  },
  hit: () => {
    tone(150, 0, 0.28, "sawtooth", 0.2, 45);
    tone(900, 0, 0.08, "square", 0.08, 200);
  },
  power: () => {
    [330, 440, 554, 659, 880].forEach((f, i) => tone(f, i * 0.05, 0.15, "square", 0.06));
    tone(120, 0.3, 0.6, "sawtooth", 0.22, 35);
  },
  splat: () => tone(260, 0, 0.5, "sawtooth", 0.14, 50),
  grr: () => {
    tone(95, 0, 0.35, "sawtooth", 0.13, 70);
    tone(80, 0.3, 0.4, "sawtooth", 0.13, 55);
  },
  step: () => tone(190, 0, 0.05, "sine", 0.05),
  alert: () => [660, 880, 660, 880].forEach((f, i) => tone(f, i * 0.08, 0.09, "square", 0.05)),
  fly: () => tone(300, 0, 0.4, "sine", 0.12, 900),
  boing: () => tone(420, 0, 0.35, "sine", 0.18, 120),
  tick: () => tone(520, 0, 0.07, "square", 0.06),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.22, "triangle", 0.14)),
  evo: () => [392, 440, 494, 523, 587, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.2, "square", 0.05)),
  gate: () => {
    tone(70, 0, 1.2, "sawtooth", 0.08, 140);
    [523, 784, 1047, 1319].forEach((f, i) => tone(f, 0.5 + i * 0.12, 0.4, "triangle", 0.12));
  },
};

// ---- pictures
const glyph = (L, low) => {
  // a number's second face are its dots, as the small letter is the big one's
  if (/^\d+$/.test(L)) return low ? dots(+L) : `<svg viewBox="0 0 100 100"><text x="50" y="${[80, 80, 76, 68][L.length]}" text-anchor="middle" font-family="Andika" font-weight="700" font-size="${[84, 84, 70, 48][L.length]}" fill="#23304a">${L}</text></svg>`;
  const t = label(L, low),
    size = [84, 84, 62, 46][t.length];
  return `<svg viewBox="0 0 100 100"><text x="50" y="${(low ? 74 : 80) - (84 - size) * 0.3}" text-anchor="middle" font-family="Andika" font-weight="700" font-size="${size}" fill="#23304a">${t}</text></svg>`;
};
// in the number game every answer is a card with the printed number under its figures: 86, 87 and 78 must not run together
const cap_ = (L) => (NUM ? `<b class="cap">${L}</b>` : "");
// words stand as in a book, "Limo", once every letter of theirs has its crown, and always near the end
const asInBooks = (code) => !NUM && (lvl() >= 12 || [...code].every((L) => evo(L)));
const letterOf = (code, i) => glyph(code[i], i > 0 && asInBooks(code));
const mon = (L, e = evo(L), cls = "idle") =>
  big(L) ? `<div class="mon duo ${cls}" data-l="${L}">${[...L].map((d) => `<img src="${src(d)}">`).join("")}</div>` :
  `<div class="mon ${TEAMS[L] ? "team " : ""}${cls}" data-l="${L}"><img src="${src(L)}">${e ? `<img class="crown" style="left:${INFO[L].cx}%;top:${INFO[L].cy}%" src="${src("crown")}">${NUM ? "" : `<span class="tag">${glyph(L, true)}</span>`}` : ""}</div>`;
const star = (on, nw) =>
  `<svg class="star ${on ? "on" : ""} ${nw ? "new" : ""}" viewBox="0 0 24 24"><path d="M12 2l3 6.700 7.200.8-5.400 4.900 1.500 7.200L12 18l-6.300 3.600 1.500-7.200L1.800 9.500 9 8.700z" stroke-linejoin="round"/></svg>`;
const EAR =
  '<svg viewBox="0 0 24 24" fill="none" stroke="#23304a" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.500v5h4l5 4.500V5L7 9.500z" fill="#23304a"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18.300 6a8.500 8.500 0 0 1 0 12"/></svg>';
function wave() {
  const w = $(".wave");
  w.classList.remove("go");
  void w.offsetWidth;
  w.classList.add("go");
  document.querySelectorAll("#wild .mon").forEach(sing);
}
function sing(m) {
  m.classList.remove("say");
  void m.offsetWidth;
  m.classList.add("say");
}
function confetti(k = 40) {
  for (let i = 0; i < k; i++) {
    const e = document.createElement("i");
    e.className = "conf";
    e.style.background = pick(["#ffd21f", "#2f9bff", "#ff5a36", "#58c322", "#a24be0", "#fff"]);
    document.body.append(e);
    const a = Math.random() * 6.28,
      r = 20 + Math.random() * 50;
    e.animate(
      [
        { transform: "none", opacity: 1 },
        { transform: `translate(${Math.cos(a) * r}vmin,${Math.sin(a) * r - 15}vmin) rotate(400deg)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${Math.cos(a) * r * 1.1}vmin,${Math.sin(a) * r + 45}vmin) rotate(800deg)`, opacity: 0 },
      ],
      { duration: 1500 + Math.random() * 700, easing: "ease-out" },
    ).onfinish = () => e.remove();
  }
}

// ---- scenes: each owns its waits; a later scene drops the earlier one's
let run = 0;
const never = new Promise(() => {});
// the same arrow at the same place leads out of every game, without a loss and without a word
let goBack = () => {};
$("#back").onclick = () => goBack();
function scene(id, fn) {
  const me = ++run,
    on = () => me === run;
  hush();
  document.querySelectorAll(".scene").forEach((s) => s.classList.toggle("on", s.id === id));
  $("#back").hidden = ["world", "title", "party", "rest", "lab", "cake"].includes(id);
  goBack = () => goWorld();
  fn({
    on,
    wait: (ms) => new Promise((r) => setTimeout(() => on() && r(), ms)),
    say: async (...k) => {
      await speak(k);
      return on() ? undefined : never;
    },
    // like say, but what comes after it is dropped once the child taps on: taps interrupt the explaining, never the other way round
    tell: async (...k) => ((await speak(k)) && on() ? undefined : never),
  });
}

// ---- the world: six regions one above the other, walled in, each word gate the way to the next. 1 unit = 0.85 vmin.
const RW = 260,
  RH = 190,
  NR = 16,
  GX = [182, 74, 170, 82, 150, 130, 178, 80, 186, 74, 160, 204, 80, 178, 92]; // GX[k]: where region k's gate stands on its upper edge
const REG = [
  {
    g: "#8fdd22",
    d: "#79c512",
    p: "#ecca86",
    e: "#c79a4f",
    wall: ["oak", 38],
    deco: [
      ["flower", 21, 7],
      ["oak", 36, 5],
      ["rock", 18, 4],
      ["bush", 24, 4],
    ],
    tint: null,
    fx: ["#fff", "#ffd21f", "#ff9ac2"],
    fight: null,
  },
  {
    g: "#3fab42",
    d: "#2f9335",
    p: "#c9a468",
    e: "#8d6a35",
    wall: ["fir", 32],
    deco: [
      ["mush", 20, 9],
      ["fir", 31, 11],
      ["rock", 18, 4],
      ["bush", 23, 3],
    ],
    tint: null,
    fx: ["#c7e86a", "#e9a33b"],
    fight: "#0a4a2a55",
  },
  {
    g: "#f8dd92",
    d: "#e8c673",
    p: "#fff0c0",
    e: "#d9b45f",
    wall: ["palm", 34],
    deco: [
      ["palm", 34, 8],
      ["sandc", 23, 6],
      ["rock", 17, 4],
    ],
    tint: ["#d9b84a", 0.38],
    fx: ["#fff"],
    fight: "#ffd97a44",
  },
  {
    g: "#eef8ff",
    d: "#cfe6f7",
    p: "#cfe0ef",
    e: "#a3c0da",
    wall: ["snowfir", 32],
    deco: [
      ["snowfir", 31, 9],
      ["snowman", 20, 7],
      ["rock", 18, 3],
    ],
    tint: ["#e6f5ff", 0.62],
    fx: ["#fff", "#fff", "#e4f4ff"],
    fight: "#dff2ff88",
  },
  {
    g: "#e0a262",
    d: "#cd8b4b",
    p: "#b97a45",
    e: "#8c5529",
    wall: ["lava", 29],
    deco: [
      ["cactus", 18, 9],
      ["lava", 26, 6],
      ["rock", 18, 4],
    ],
    tint: ["#e08a1e", 0.45],
    fx: ["#ff8a1f", "#ffd21f"],
    fight: "#ff7a1f44",
  },
  {
    g: "#7b66a6",
    d: "#6a5694",
    p: "#a99bcb",
    e: "#54427c",
    wall: ["spook", 35],
    deco: [
      ["spook", 34, 8],
      ["torch", 13, 8],
      ["rock", 18, 4],
    ],
    tint: ["#7a3fd0", 0.45],
    fx: ["#c9a8ff", "#8ef0ff"],
    fight: "#3a1d7888",
  },
  {
    g: "#5868b8",
    d: "#4a59a4",
    p: "#9aa6de",
    e: "#36438a",
    wall: ["crystal", 27],
    deco: [
      ["crystal", 22, 11],
      ["rock", 18, 5],
    ],
    tint: ["#4a6bff", 0.45],
    fx: ["#8ef0ff", "#c9d6ff"],
    fight: "#1d2b7a77",
  },
  {
    g: "#ffc4dd",
    d: "#f7a9cb",
    p: "#fff3da",
    e: "#e39bb8",
    wall: ["lolli", 22],
    deco: [
      ["lolli", 20, 8],
      ["ginger", 31, 5],
      ["flower", 20, 4],
    ],
    tint: ["#ff8ac0", 0.35],
    fx: ["#fff", "#ffe27a", "#a8f0ff"],
    fight: "#ff9acb55",
  },
  {
    g: "#37a551",
    d: "#2a8f43",
    p: "#d2b06c",
    e: "#8f6f36",
    wall: ["palm", 34],
    deco: [
      ["jflower", 27, 10],
      ["palm", 34, 6],
      ["mush", 19, 4],
    ],
    tint: null,
    fx: ["#ffd21f", "#ff8a5a"],
    fight: "#0a5a3a55",
  },
  {
    g: "#c4e8ff",
    d: "#a9d9f8",
    p: "#ffffff",
    e: "#9cc9ea",
    wall: ["cloud", 33],
    deco: [
      ["cloud", 31, 10],
      ["flower", 19, 4],
    ],
    tint: ["#ffffff", 0.5],
    fx: ["#fff", "#fff"],
    fight: "#dff2ff77",
  },
  {
    g: "#b9bccb",
    d: "#a2a6b8",
    p: "#e3e5ee",
    e: "#8a8fa5",
    wall: ["moon", 26],
    deco: [
      ["rocket", 23, 5],
      ["moon", 22, 8],
    ],
    tint: ["#a9b0d8", 0.55],
    fx: ["#fff", "#ffe27a"],
    fight: "#1b1d4488",
  },
  {
    g: "#9a4a40",
    d: "#863c34",
    p: "#d59a78",
    e: "#642822",
    wall: ["spike", 30],
    deco: [
      ["spike", 27, 9],
      ["lava", 26, 6],
    ],
    tint: ["#e0551e", 0.45],
    fx: ["#ff8a1f", "#ffd21f"],
    fight: "#7a1a0a66",
  },
  {
    g: "#3688cc",
    d: "#2c77b6",
    p: "#f3e0a6",
    e: "#cbb06e",
    wall: ["coral", 30],
    deco: [
      ["kelp", 21, 11],
      ["shell", 23, 5],
      ["coral", 24, 5],
    ],
    tint: ["#1f6fd0", 0.5],
    fx: ["#dff6ff", "#ffffff"],
    fight: "#0a3a8a66",
  },
  {
    g: "#a9c86a",
    d: "#97b659",
    p: "#ddd2bc",
    e: "#9c9078",
    wall: ["tower", 33],
    deco: [
      ["knight", 16, 8],
      ["tower", 32, 4],
      ["flower", 20, 5],
    ],
    tint: null,
    fx: ["#fff", "#ffd21f"],
    fight: "#d9c9a033",
  },
  {
    g: "#7fa862",
    d: "#6d9552",
    p: "#e0b881",
    e: "#94703f",
    wall: ["mush", 25],
    deco: [
      ["mushhouse", 30, 5],
      ["pumpkin", 20, 9],
      ["mush", 20, 5],
    ],
    tint: ["#b9802a", 0.3],
    fx: ["#ffb347", "#ffd98a"],
    fight: "#8a4a1a44",
  },
  {
    g: "#959bb2",
    d: "#8288a1",
    p: "#d3d9ea",
    e: "#5f657c",
    wall: ["rune", 28],
    deco: [
      ["rune", 24, 9],
      ["rock", 18, 6],
      ["lantern", 14, 5],
    ],
    tint: ["#6fa0ff", 0.4],
    fx: ["#9fe8ff", "#ffffff"],
    fight: "#2a3a6a66",
  },
];
const WATER = [
  { r: 0, x: 208, y: -62, rx: 27, ry: 15, c: "#27b9f2" },
  { r: 0, x: 40, y: -138, rx: 19, ry: 11, c: "#27b9f2" },
  { r: 1, x: 200, y: -RH - 80, rx: 26, ry: 15, c: "#1c93c9" },
  { r: 3, x: 196, y: -3 * RH - 88, rx: 34, ry: 19, c: "#a5e2fb" },
  { r: 3, x: 52, y: -3 * RH - 52, rx: 22, ry: 12, c: "#a5e2fb" },
  { r: 4, x: 206, y: -4 * RH - 70, rx: 25, ry: 14, c: "#ff6a14" },
  { r: 4, x: 44, y: -4 * RH - 118, rx: 23, ry: 13, c: "#ff6a14" },
  { r: 5, x: 208, y: -5 * RH - 76, rx: 25, ry: 14, c: "#8d3fe8" },
  { r: 6, x: 204, y: -6 * RH - 108, rx: 27, ry: 15, c: "#35d6f5" },
  { r: 7, x: 48, y: -7 * RH - 74, rx: 24, ry: 13, c: "#8a4b22" },
  { r: 8, x: 206, y: -8 * RH - 66, rx: 28, ry: 15, c: "#1c93c9" },
  { r: 8, x: 44, y: -8 * RH - 128, rx: 20, ry: 11, c: "#1c93c9" },
  { r: 9, x: 50, y: -9 * RH - 62, rx: 24, ry: 13, c: "#5bb4f0" },
  { r: 10, x: 204, y: -10 * RH - 84, rx: 24, ry: 13, c: "#4a4f6e" },
  { r: 11, x: 46, y: -11 * RH - 80, rx: 24, ry: 13, c: "#ff6a14" },
  { r: 11, x: 212, y: -11 * RH - 120, rx: 22, ry: 12, c: "#ff6a14" },
  { r: 12, x: 206, y: -12 * RH - 100, rx: 26, ry: 15, c: "#123f7a" },
  { r: 13, x: 46, y: -13 * RH - 86, rx: 25, ry: 13, c: "#3fa7e0" },
  { r: 14, x: 204, y: -14 * RH - 70, rx: 23, ry: 12, c: "#5aa06a" },
  { r: 15, x: 48, y: -15 * RH - 92, rx: 25, ry: 14, c: "#7fe0ff" },
];
const seaX = (y) => 208 + Math.sin(y * 0.09) * 5 + Math.sin(y * 0.031) * 6; // the beach's shore
const WAY = [];
for (let k = 0; k < NR; k++) {
  const y = -k * RH,
    x0 = k ? GX[k - 1] : 130,
    x1 = k < NR - 1 ? GX[k] : 130,
    a = k % 2 ? 168 : 88;
  WAY.push([x0, y + (k ? 0 : -6)], [x0 + (a - x0) * 0.35, y - 42], [a, y - 84], [(a + x1) / 2, y - RH * 0.7], [x1, y - RH + 34]);
}
WAY.push([130, -NR * RH + 34]);
const RND = (
  (s) => () =>
    ((s = (Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5) | 0), (s ^= s + Math.imul(s ^ (s >>> 7), 61 | s)), (s ^ (s >>> 14)) >>> 0) /
    4294967296
)(20261227);
const segD = (x, y, a, b) => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
};
const wayD = (x, y) => {
  let d = 1e9;
  for (let i = 1; i < WAY.length; i++) d = Math.min(d, segD(x, y, WAY[i - 1], WAY[i]));
  return d;
};
const TREE = { x: 66, y: -36, w: 48 },
  CASTLE = { x: 130, y: -6 * RH + 30, w: 84 },
  LAIR = { x: 130, y: -12 * RH + 36 },
  PEAK = { x: 130, y: -NR * RH + 44 };
const wet = (x, y, m) =>
  [TREE, LAIR, PEAK].some((o) => Math.abs(x - o.x) < 30 && y < o.y + 26 && y > o.y - 40) ||
  (Math.abs(x - 130) < 52 && y < -6 * RH + 64 && y > -6 * RH - 76) ||
  WATER.some((w) => ((x - w.x) / (w.rx + m)) ** 2 + ((y - w.y) / (w.ry + m)) ** 2 < 1) ||
  (y < -2 * RH + 4 && y > -3 * RH && x > seaX(y) - m);
const PATCH = [],
  THINGS = [],
  COINS = [];
for (let k = 0; k < NR; k++) {
  const y0 = -k * RH;
  let i = 0,
    far = (x, y, l, m) => l.every((o) => Math.hypot(o.x - x, (o.y - y) * 1.3) > m);
  for (let t = 0; i < 8 && t < 4000; t++) {
    const x = 26 + RND() * 208,
      y = y0 - 22 - RND() * (RH - 66);
    if (wet(x, y, 18) || wayD(x, y) < 13 || !far(x, y, PATCH, t < 2500 ? 42 : 32)) continue;
    PATCH.push({ x, y, r: k });
    i++;
  }
  const w = REG[k];
  for (let x = 2; x < RW; x += 15.5) {
    const top = y0 - RH;
    if (k === NR - 1 || Math.abs(x - GX[k]) > (k === 5 ? 44 : 21))
      THINGS.push({ s: w.wall[0], x: x + RND() * 4 - 2, y: top + RND() * 3, w: w.wall[1] * (0.92 + RND() * 0.16) });
  }
  for (let y = y0 - 8; y > y0 - RH + 12; y -= 17) {
    THINGS.push({ s: w.wall[0], x: -2 + RND() * 5, y, w: w.wall[1] });
    if (k !== 2) THINGS.push({ s: w.wall[0], x: RW - 3 + RND() * 5, y, w: w.wall[1] });
  }
  if (!k) for (let x = 6; x < RW; x += 16) THINGS.push({ s: "oak", x, y: 27, w: 38 });
  for (const [s, wd, cnt] of w.deco)
    for (let c = 0, t = 0; c < cnt && t < 900; t++) {
      const x = 20 + RND() * 220,
        y = y0 - 14 - RND() * (RH - 48);
      if (
        wet(x, y, wd * 0.5) ||
        wayD(x, y) < 9 + wd * 0.45 ||
        !far(x, y, PATCH, 20 + wd * 0.25) ||
        !far(
          x,
          y,
          THINGS.filter((o) => o.solid),
          17,
        ) ||
        (k === 5 && Math.abs(x - 130) < 50 && y < y0 - RH + 64)
      )
        continue;
      THINGS.push({
        s,
        x,
        y,
        w: wd * (0.9 + RND() * 0.2),
        solid: s === "flower" ? 0 : s === "oak" || s === "fir" || s === "palm" || s === "snowfir" || s === "spook" ? 5 : wd * 0.36,
      });
      c++;
    }
  for (let c = 0, t = 0; c < 10 && t < 900; t++) {
    const x = 22 + RND() * 216,
      y = y0 - 16 - RND() * (RH - 56);
    if (
      wet(x, y, 8) ||
      !far(
        x,
        y,
        THINGS.filter((o) => o.solid),
        12,
      ) ||
      !far(x, y, PATCH, 17) ||
      !far(x, y, COINS, 20)
    )
      continue;
    COINS.push({ x, y, r: k, i: COINS.length });
    c++;
  }
}
for (const [o, s] of [
  [TREE, 11],
  [LAIR, 13],
  [PEAK, 15],
])
  THINGS.push({ x: o.x, y: o.y, solid: s, w: 0 });
// the games' places: three of a region's own, one of the others; the first land gets one each once he knows them
const STATIONS = [];
{
  const own = ["balloon", "chest", "egg", "sign"],
    any = ["any", "any", "any"],
    set = (k) =>
      k < 6 ? [...any, own[k % 4]] : k < 10 ? [...any, own[k - 6], own[k - 6], ...(k > 6 ? [own[k - 7]] : [])] : [...any, ...own];
  for (let k = 0; k < NR; k++)
    for (const [q, s] of set(k).entries())
      for (let t = 0; t < 3000; t++) {
        const x = 26 + RND() * 208,
          y = -k * RH - 24 - RND() * (RH - 70),
          far = (l, m) => l.every((o) => Math.hypot(o.x - x, (o.y - y) * 1.3) > m);
        if (
          wet(x, y, 14) ||
          wayD(x, y) < 14 ||
          (k && Math.hypot(x - GX[k - 1], y + k * RH + 30) < 24) ||
          !far(PATCH, 24) ||
          !far(
            THINGS.filter((o) => o.solid),
            t < 1500 ? 20 : 15,
          ) ||
          !far(STATIONS, t < 1500 ? 44 : 26)
        )
          continue;
        STATIONS.push({ x, y, r: k, s, j: q, i: STATIONS.length });
        break;
      }
}
const used = new Set(),
  live = (o) => !used.has(o.i) && o.r <= lvl() && openKind(o);
const SPR = {};
let sprReady;
function loadSprites() {
  return (sprReady ??= Promise.all(
    [
      ...FIGURES.flatMap((h) => ["w00", "w01", "w02", "w10", "w11", "w12", "w13", "w20", "w21", "w22", "sit"].map((f) => h + "_" + f)),
      "oak",
      "flower",
      "fir",
      "mush",
      "palm",
      "sandc",
      "snowfir",
      "snowman",
      "cactus",
      "lava",
      "spook",
      "torch",
      "rock",
      "bush",
      "grass",
      "gate",
      "gateopen",
      "castle",
      "coin",
      "crown",
      "g_idle",
      "crystal",
      "lolli",
      "ginger",
      "jflower",
      "cloud",
      "rocket",
      "moon",
      "spike",
      "egg",
      "chest",
      "chestopen",
      "sign",
      "d_idle",
      "d_out",
      "d_fly",
      "coral",
      "kelp",
      "shell",
      "tower",
      "knight",
      "mushhouse",
      "pumpkin",
      "rune",
      "drum",
      "treehouse",
      "hoop",
      "lantern",
      "raven",
      "raven_fly",
      "slideway",
      "frame",
      "octo",
      "octo_joy",
      "ghost",
      "ghost_joy",
      "giant",
      "giant_joy",
      ...LETTERS,
      ...numberOrder(10),
    ].map(async (k) => {
      const i = new Image();
      i.src = src(k);
      await i.decode();
      SPR[k] = i;
    }),
  ).then(() => {
    REG.forEach((r, k) => {
      const c = document.createElement("canvas"),
        g = SPR.grass;
      c.width = g.width;
      c.height = g.height;
      const x = c.getContext("2d");
      x.drawImage(g, 0, 0);
      if (r.tint) {
        x.globalCompositeOperation = "source-atop";
        x.globalAlpha = r.tint[1];
        x.fillStyle = r.tint[0];
        x.fillRect(0, 0, c.width, c.height);
      }
      SPR["grass" + k] = c;
      const t = document.createElement("canvas");
      t.width = t.height = 512;
      const y = t.getContext("2d");
      y.fillStyle = r.g;
      y.fillRect(0, 0, 512, 512);
      y.strokeStyle = y.fillStyle = r.d;
      y.lineWidth = 5;
      y.lineCap = "round";
      for (let i = 0; i < 26; i++) {
        const a = 30 + RND() * 452,
          b = 30 + RND() * 452;
        y.globalAlpha = 0.8;
        y.beginPath();
        if (k === 0 || k === 1 || k === 8 || k === 13 || k === 14) {
          y.moveTo(a - 9, b - 9);
          y.quadraticCurveTo(a - 5, b - 2, a - 3, b + 4);
          y.moveTo(a, b - 14);
          y.lineTo(a, b + 4);
          y.moveTo(a + 9, b - 9);
          y.quadraticCurveTo(a + 5, b - 2, a + 3, b + 4);
          y.stroke();
        } else if (k === 2 || k === 7) {
          y.arc(a, b, 3 + RND() * 3, 0, 7);
          y.fill();
        } else if (k === 3 || k === 9 || k === 10 || k === 12) {
          y.ellipse(a, b, 16 + RND() * 14, 5, 0, 0, 7);
          y.fill();
        } else {
          y.moveTo(a - 14, b);
          y.lineTo(a - 3, b + 6);
          y.lineTo(a + 4, b - 3);
          y.lineTo(a + 15, b + 4);
          y.stroke();
        }
      }
      r.pat = t;
    });
  }));
}

// ---- walking about
let from = null,
  flying = false,
  hero = null,
  goal = null,
  keys = {},
  hot = [],
  inWorld = false,
  last = null,
  trail = [],
  grum = null,
  cam = null,
  down = null,
  phase = 0,
  face = "d",
  flip = false,
  moving = false,
  stepN = 0,
  bits = [],
  gone = new Set(),
  bumped = 0,
  stuck = 0,
  singing = {},
  air = [];
const world = $("#world"),
  cv = $("#map"),
  cx = cv.getContext("2d");
const region = (y) => Math.max(0, Math.min(NR - 1, Math.floor(-y / RH)));
const birth = (k) => (k === 6 ? { x: 130, y: -6 * RH - 76 } : k ? { x: GX[k - 1], y: -k * RH - 30 } : { x: 130, y: -26 });
const team = () => [...ORDER].filter(n);
for (const id of ["#duel", "#fight", "#spell", "#title", "#pop", "#read", "#party", "#octo", "#drum", "#rhyme", "#memo", "#giant", "#twist", "#slide", "#look", "#letter", "#ear", "#line_", "#hunt", "#cake", "#duo", "#pup"])
  $(id).style.backgroundImage = `url(${src("fight")})`;
const mood = () => {
  const f = REG[region(hero?.y ?? 0)].fight,
    u = `url(${src("fight")})`;
  for (const id of ["#duel", "#fight", "#spell", "#pop", "#read", "#octo", "#drum", "#rhyme", "#memo", "#giant", "#twist", "#slide", "#look", "#letter", "#ear", "#line_", "#hunt", "#cake", "#duo", "#pup"])
    $(id).style.backgroundImage = f ? `linear-gradient(${f},${f}),${u}` : u;
};
$("#night").style.backgroundImage = `url(${src("bg_night")})`;
$("#room").style.backgroundImage = `url(${src("bg_room")})`;
for (const i of [6, 7, 8, 9, 10, 11, 12]) $("#hear" + i).innerHTML = EAR;
$("#hear").innerHTML = $("#hear2").innerHTML = $("#hear4").innerHTML = $("#hear5").innerHTML = EAR;
$("#title .cast").innerHTML = [..."masoli"].map((L) => mon(L, false)).join("");
const esc = (t) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
function heroes() {
  $("#heroes").style.setProperty("--k", HEROES.length);
  $("#heroes").innerHTML = HEROES.map(
    (h) =>
      `<button data-h="${h.id}" class="${h === held ? "on" : ""}" aria-label="${esc(h.name)}" aria-pressed="${h === held}"><img alt="" src="${src(h.figure + "_cheer")}"><span>${esc(h.name)}</span></button>`,
  ).join("");
  $("#heroes")
    .querySelectorAll("button")
    .forEach((b) => (b.onclick = () => {
      choose(b.dataset.h);
      ac && buf["w_" + heldName()] ? speak(["w_" + heldName()]) : deviceVoice(held.name);
      if (held.id === "gast") guestBox();
    }));
}
// every visitor may start afresh and choose a figure; the last visitor's friends are kept until then
function guestBox() {
  const box = $("#guestbox"),
    old = everPlayed(),
    draw_ = () => {
      $("#guestbox .figs").innerHTML = ["boy", "girl", "dad"].map((f) => `<button data-f="${f}" class="${held.figure === f ? "on" : ""}" aria-label="Figur"><img src="${src(f + "_cheer")}"></button>`).join("");
      $("#guestbox .figs").querySelectorAll("button").forEach((b) => (b.onclick = () => {
        held.figure = b.dataset.f;
        localStorage.setItem("lautlinge-gastfigur", held.figure);
        heroes();
        draw_();
      }));
    };
  draw_();
  $("#guestbox .fresh").hidden = !old; // a new guest only has to say go
  $("#guestbox .fresh").innerHTML = `<img src="${src("egg")}">`;
  box.classList.add("on");
  const close = () => box.classList.remove("on");
  $("#guestbox .go").onclick = close;
  const pals_ = [readSave("lautlinge:gast"), readSave("lautlinge:gast:zahlen")].flatMap((o) => Object.keys(o).filter((k) => /^n:/.test(k) && o[k] && INFO[k.slice(2)])).slice(-3);
  $("#guestbox .go").querySelectorAll("img").forEach((e) => e.remove());
  if (old) $("#guestbox .go").insertAdjacentHTML("beforeend", pals_.map((k) => `<img src="${src(k.slice(2))}">`).join("")); // whose friends these are
  let sure = false;
  $("#guestbox .fresh").classList.remove("sure");
  $("#guestbox .fresh").onclick = () => {
    if (!sure) {
      if ($("#guestbox .fresh").classList.contains("sure")) return;
      // a quick double tap is no answer; and the question is taken back when nobody confirms it
      $("#guestbox .fresh").classList.add("sure");
      setTimeout(() => (sure = true), 1300);
      setTimeout(() => {
        sure = false;
        $("#guestbox .fresh").classList.remove("sure");
      }, 8000);
      return ac ? speak(["v_fresh"]) : deviceVoice(LINES.v_fresh);
    }
    for (const k of ["", ":zahlen"]) {
      localStorage.setItem("lautlinge:gast" + k, "{}");
      touch("lautlinge:gast" + k);
    }
    choose("gast");
    close();
  };
  box.onclick = (e) => e.target === box && close();
}
function choose(id) {
  const h = HEROES.find((x) => x.id === id);
  if (!h) return;
  held = h;
  try {
    localStorage.setItem(HELD, id);
  } catch {}
  setMode(NUM);
  hero = null;
  hud();
  heroes();
}
{
  const m = location.hash.match(/held=(\w+)/);
  if (m) choose(m[1]);
  if (m && !location.hash.includes("save=")) history.replaceState(null, "", location.pathname);
}
heroes();

$("#bush").innerHTML = `<img src="${src("bush")}"><div class="eyes"><i></i><i></i></div>`;
const ready = () => charge() >= NEED;
const look = (f) => {
  face = f;
};
function flyBtn() {
  const b = $("#flyb");
  b.hidden = !num("dragon");
  b.classList.toggle("on", flying);
}
// four gems glow and the fifth waits: for a letter or number that is not known well enough yet. Its picture stands in the fifth place.
const lacking = () => (num("charge") >= NEED - 1 ? fresh().find((L) => !(n(L) >= 2 && (num("g:" + L) > 0 || n(L) >= 4))) : null);
function hud() {
  const wait = lacking(),
    sums = !wait && num("charge") >= NEED - 1 && sumsOpen();
  $("#gems").innerHTML =
    Array.from({ length: NEED }, (_, i) => (i === NEED - 1 && sums ? `<i class="gem wants plus">+<u>${"●".repeat(Math.min(4, num("hereok:" + lvl())))}${"○".repeat(Math.max(0, 4 - num("hereok:" + lvl())))}</u></i>` : i === NEED - 1 && wait ? `<i class="gem wants"><img src="${src(wait)}"></i>` : `<i class="gem ${i < charge() ? "on" : ""}"></i>`)).join("") +
    `<span id="coins"><img src="${src("coin")}">${num("coins")}</span>`;
}
function rehot() {
  const r = region(hero.y),
    c = PATCH.filter((p) => p.r === r && Math.hypot(p.x - hero.x, p.y - hero.y) > 24);
  hot = ready() ? [] : shuffle(c).slice(0, 5);
}
// The Lautlinge follow his footprints. Each has its place a fixed way behind him, measured along the path he took, and
// glides there, so none ever jumps from print to print; it hops by the ground it covers, and comes to rest with him.
const GAP = 10.5,
  LEAD = 12;
let mates = [];
function fan() {
  trail = [];
  for (let i = 0; i < 230; i++) trail.push({ x: hero.x - Math.sin(i * 0.11) * 7, y: hero.y + i * 0.3 });
  mates = [];
  follow(0);
}
function follow(dt) {
  const N = followers().length;
  let i = 0,
    run = 0,
    a = hero;
  const f = dt ? 1 - Math.exp(-dt * 14) : 1;
  const settle = (x, y) => {
    const m = mates[i];
    if (!m) mates[i] = { x, y, way: i * 2, go: 0 };
    else {
      const dx = (x - m.x) * f,
        dy = (y - m.y) * f,
        d = Math.hypot(dx, dy);
      m.x += dx;
      m.y += dy;
      m.way += d;
      if (dt) m.go += (Math.min(1, d / dt / 40) - m.go) * Math.min(1, dt * 10);
    }
    i++;
  };
  for (const b of trail) {
    const l = Math.hypot(b.x - a.x, b.y - a.y);
    while (i < N && l > 0 && run + l >= LEAD + i * GAP) {
      const t = (LEAD + i * GAP - run) / l;
      settle(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
    }
    run += l;
    a = b;
    if (i >= N) break;
  }
  while (i < N) settle(a.x, a.y);
  mates.length = N;
}
// only time really spent playing counts: not the start screen, not a phone in a pocket
let spent = 0;
setInterval(() => !document.hidden && !$("#title.on") && !$("#rest.on") && spent++, 1000);
function goWorld(line) {
  // a quarter of an hour is long: the question comes once, at the next quiet moment
  if (!testing && spent > 15 * 60) return restScene(() => goWorld(line));
  rollBig();
  scene("world", async (c) => {
    if (!hero) {
      hero = birth(Math.min(lvl(), NR - 1));
      cam = null;
    }
    flying = false;
    flyBtn();
    hud();
    rehot();
    mood();
    goal = null;
    keys = {};
    down = null;
    if (!trail.length || Math.hypot(trail[0].x - hero.x, trail[0].y - hero.y) > 4) fan();
    else follow(0);
    cv.focus?.();
    from = { x: hero.x, y: hero.y }; // nothing starts by itself where he arrives: he has to walk a few steps first
    inWorld = true;
    wake = Date.now();
    grum = null;
    const thieves =
        !ready() &&
        !rob &&
        (lvl() !== 12 || num("did:land3") > 0) &&
        team().length >= 4 &&
        lvl() >= 2 &&
        !line &&
        (num("did:raven") ? Math.random() < 0.3 : newPlays() > 0 || Math.random() < 0.5),
      fights = !thieves && !rob && team().length >= 3 && !ready() && (num("rest") <= 0 || wantsSums());
    if (rob) {
      const p = pick(PATCH.filter((q) => q.r === region(hero.y)));
      rob.x = p.x;
      rob.y = p.y;
      rob.tx = null;
    }
    if (thieves)
      (async () => {
        await c.wait(2600);
        if (inWorld && !flying && !rob) {
          const L = pick(team()),
            s = Math.random() < 0.5 ? -1 : 1;
          rob = { x: hero.x + s * 95, y: hero.y - 70, L, st: "come", flip: s > 0 };
        }
      })();
    if (fights) {
      const r = region(hero.y),
        s = PATCH.filter((p) => p.r === r && Math.hypot(p.x - hero.x, p.y - hero.y) > 62),
        p = pick(s.length ? s : PATCH.filter((q) => q.r === r));
      grum = { x: p.x, y: p.y + 6, tx: p.x, ty: p.y + 6, t: 0, r };
    }
    await c.wait(350);
    if (lvl() === 12 && !num("did:land3")) {
      did("land3");
      await c.say("v_land3", 300, "v_new");
    } else if (ready()) await c.say("v_gate");
    else if (fights && !num("wins")) await c.say(...(line || []), "v_grum");
    else if (NUM && num("charge") >= NEED && sumsOpen() && !line) await c.say("v_onemore_sum");
    else if (lacking() && !line) await c.say("v_onemore", "l_" + lacking());
    else if (line) await c.say(...line);
    for (let calls = 0; calls < 2; ) {
      await c.wait(3000);
      if (Date.now() - wake > 15000) {
        calls++; // twice at most: a child that looks around is not to be hurried
        wake = Date.now();
        await c.say(ready() ? "v_gate" : "v_grass");
      }
    }
  });
}
const U = () => Math.min(innerWidth, innerHeight) * 0.0085;
const toWorld = (px, py) => ({ x: cam.x + (px - innerWidth / 2) / U(), y: cam.y + (py - innerHeight / 2) / U() });
cv.addEventListener("pointerdown", (e) => {
  if (!inWorld || !cam) return;
  wake = Date.now();
  const p = toWorld(e.clientX, e.clientY);
  for (const [i, L] of followers().entries()) {
    const q = mate(i);
    if (Math.abs(q.x - p.x) < 6 && p.y < q.y + 2 && p.y > q.y - 14) {
      singing[L] = performance.now();
      PALS.includes(L) ? sfx.right() : speak(["l_" + L]);
      return;
    }
  }
  if (rob?.st === "flee" && Math.abs(rob.x - p.x) < 14 && p.y < rob.y + 4 && p.y > rob.y - 32) {
    goal = { rob: 1 };
    return;
  }
  if (Math.abs(p.x - TREE.x) < 18 && p.y < TREE.y + 2 && p.y > TREE.y - 40) {
    goal = { x: TREE.x, y: TREE.y + 12 };
    return;
  }
  if (grum && Math.abs(grum.x - p.x) < 12 && p.y < grum.y + 3 && p.y > grum.y - 24) {
    goal = { grum: 1 };
    return;
  }
  const g = hot.find((h) => Math.abs(h.x - p.x) < 14 && p.y < h.y + 4 && p.y > h.y - 24);
  if (g) {
    goal = { x: g.x, y: g.y + 1 };
    return;
  }
  for (const o of STATIONS)
    if (live(o) && Math.abs(o.x - p.x) < 12 && p.y < o.y + 3 && p.y > o.y - 24) {
      goal = { x: o.x, y: o.y + 4 };
      return;
    }
  if (Math.abs(p.x - 130) < 40 && p.y < CASTLE.y + 2 && p.y > CASTLE.y - 60 && hero.y > -6 * RH) {
    goal = { x: 130, y: CASTLE.y + 7 };
    return;
  }
  for (let k = 0; k < NR - 1; k++)
    if (k !== 5 && Math.abs(p.x - GX[k]) < 19 && p.y < -(k + 1) * RH + 3 && p.y > -(k + 1) * RH - 36 && hero.y > -(k + 1) * RH) {
      goal = { x: GX[k], y: -(k + 1) * RH + (lvl() > k ? -30 : 6) };
      return;
    }
  down = { x: e.clientX, y: e.clientY };
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener("pointermove", (e) => {
  if (down) {
    down.x = e.clientX;
    down.y = e.clientY;
  }
});
for (const t of ["pointerup", "pointercancel"])
  cv.addEventListener(t, () => {
    if (down && cam) ((goal = toWorld(down.x, down.y)), (goal.y += 3));
    down = null;
  });
const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
addEventListener("keydown", (e) => {
  if (DIR[e.key] && inWorld) {
    keys[e.key] = 1;
    goal = null;
    wake = Date.now();
    e.preventDefault();
  }
});
addEventListener("keyup", (e) => delete keys[e.key]);
addEventListener("blur", () => (keys = {}));
const mate = (i) => mates[i] || hero;
// keeps a walker out of walls, water and things; answers whether it had to
function keep(o, big) {
  const x = o.x,
    y = o.y;
  o.x = Math.max(11, Math.min(RW - 11, o.x));
  o.y = Math.min(-7, Math.max(-NR * RH + 9, o.y));
  {
    const e = -6 * RH;
    if (Math.abs(o.x - 130) < 47 && o.y < e + 34 && o.y > e - 66) {
      if (o.fx != null && Math.abs(o.fx - 130) >= 46.5) o.x = 130 + Math.sign(o.fx - 130) * 47;
      else o.y = o.from > e - 16 ? e + 34 : e - 66;
    }
  }
  for (let k = 0; k < NR - 1; k++) {
    const e = -(k + 1) * RH,
      open = !big && k !== 5 && lvl() > k && Math.abs(x - GX[k]) < 11;
    if (o.y < e + 5 && o.y > e - 26) {
      if (open) {
        o.x = Math.max(GX[k] - 8, Math.min(GX[k] + 8, o.x));
      } else o.y = o.from > e - 10 ? e + 5 : e - 26;
    }
  }
  if (o.y < -2 * RH && o.y > -3 * RH) o.x = Math.min(o.x, seaX(o.y) - 3);
  for (const w of WATER) {
    const dx = (o.x - w.x) / (w.rx + 3),
      dy = (o.y - w.y) / (w.ry + 2),
      l = Math.hypot(dx, dy);
    if (l < 1) {
      const s = 1 / (l || 1);
      o.x = w.x + dx * s * (w.rx + 3);
      o.y = w.y + dy * s * (w.ry + 2);
    }
  }
  for (const t of THINGS) {
    if (!t.solid) continue;
    const dx = o.x - t.x,
      dy = (o.y - t.y) * 1.5,
      l = Math.hypot(dx, dy),
      r = t.solid + 3;
    if (l < r) {
      const s = r / (l || 1);
      o.x = t.x + (dx || 0.1) * s;
      o.y = t.y + (dy * s) / 1.5;
    }
  }
  return Math.hypot(o.x - x, o.y - y) > 0.02;
}
function puff(x, y, c, k = 3) {
  for (let i = 0; i < k; i++)
    bits.push({ x, y, vx: (Math.random() - 0.5) * 16, vy: -4 - Math.random() * 9, t: 0, c, s: 1.3 + Math.random() * 1.3 });
}
function step(dt) {
  let dx = 0,
    dy = 0;
  for (const k in keys) {
    dx += DIR[k][0];
    dy += DIR[k][1];
  }
  if (down && cam) {
    const p = toWorld(down.x, down.y);
    goal = { x: p.x, y: p.y + 3, held: 1 };
  }
  if (goal?.rob) goal = rob ? { x: rob.x, y: rob.y, rob: 1 } : null;
  if (goal?.grum) goal = grum ? { x: grum.x, y: grum.y, grum: 1 } : null;
  const v = (flying ? 105 : 54) * dt;
  if (goal) {
    dx = goal.x - hero.x;
    dy = goal.y - hero.y;
    if (Math.hypot(dx, dy) < (goal.held ? 5 : v + 0.3)) {
      if (!goal.held) goal = null;
      dx = dy = 0;
    }
  }
  const l = Math.hypot(dx, dy);
  moving = l > 0;
  if (moving) {
    const ox = hero.x,
      oy = hero.y;
    hero.from = oy;
    hero.fx = ox;
    hero.x += (dx / l) * v;
    hero.y += (dy / l) * v;
    if (flying) {
      hero.x = Math.max(8, Math.min(RW - 8, hero.x));
      hero.y = Math.max(-(lvl() + 1) * RH + 30, Math.min(-8, hero.y));
    } else keep(hero);
    const m = Math.hypot(hero.x - ox, hero.y - oy);
    if (m < v * 0.25) {
      if ((stuck += dt) > 0.5) {
        goal = null;
        stuck = 0;
      }
    } else stuck = 0;
    if (Math.abs(dx) > Math.abs(dy) * 0.75) {
      face = "r";
      flip = dx < 0;
    } else face = dy < 0 ? "u" : "d";
    phase += m / 7.5;
    const q = Math.floor(phase);
    if (q !== stepN) {
      stepN = q;
      if (q % 2 === 0 && !flying) {
        sfx.step();
        puff(hero.x, hero.y, REG[region(hero.y)].e, 2);
      }
    }
    const t = trail[0];
    if (!t || Math.hypot(t.x - hero.x, t.y - hero.y) > 1.3) {
      trail.unshift({ x: hero.x, y: hero.y });
      trail.length = Math.min(trail.length, 230);
    }
  } else {
    phase = 1;
    stepN = 1;
  }
  const near = (x, y, r) => Math.hypot(hero.x - x, hero.y - y) < r;
  if (flying) {
    const k = region(hero.y);
    if (k !== step.r) {
      step.r = k;
      mood();
    }
  }
  if (grum && !flying) {
    const d = Math.hypot(grum.x - hero.x, grum.y - hero.y);
    grum.t -= dt;
    const chase = d < 58;
    if (chase) {
      if (!grum.mad) {
        grum.mad = 1;
        sfx.grr();
      }
      grum.tx = hero.x;
      grum.ty = hero.y;
    } else {
      grum.mad = 0;
      if (grum.t < 0) {
        const p = pick(PATCH.filter((q) => q.r === grum.r));
        grum.tx = p.x;
        grum.ty = p.y + 7;
        grum.t = 6;
      }
    }
    const a = grum.tx - grum.x,
      b = grum.ty - grum.y,
      m = Math.hypot(a, b);
    if (m > 1) {
      const s = (chase ? 19 : 11) * dt;
      grum.from = grum.y;
      grum.fx = grum.x;
      grum.x += (a / m) * s;
      grum.y += (b / m) * s;
      keep(grum, 1);
    }
    if (region(hero.y) !== grum.r) grum = null;
    else if (d < 13) return enter(duel);
  }
  if (rob && thief(dt)) return;
  if (from && Math.hypot(hero.x - from.x, hero.y - from.y) > 7) from = null;
  if (!from && !flying && near(TREE.x, TREE.y + 9, 7) && (goal == null || Math.hypot(goal.x - TREE.x, goal.y - TREE.y - 12) < 14))
    return enter(house);
  if (!from && !flying && !ready())
    for (const o of STATIONS)
      if (live(o) && near(o.x, o.y + 2, 9)) {
        const kind = kindOf(o);
        used.add(o.i);
        const a = STATIONS.filter((q) => q.r === o.r);
        if (a.every((q) => used.has(q.i))) a.forEach((q) => q !== o && used.delete(q.i));
        return enter(PLAY[kind]);
      }
  if (!from && !flying) for (const h of hot) if (near(h.x, h.y, 7)) return enter(() => encounter(next()));
  const r = region(hero.y);
  if (!ready() && hot.length && hot[0].r !== r) (rehot(), mood());
  for (const c of COINS)
    if (c.r === r && !gone.has(c.i) && near(c.x, c.y, pal() === "raven" ? 17 : 7)) {
      gone.add(c.i);
      if (COINS.every((o) => o.r !== r || gone.has(o.i)))
        COINS.forEach((o) => o.r === r && Math.hypot(o.x - hero.x, o.y - hero.y) > 40 && gone.delete(o.i));
      const L = coinL(c);
      sfx.coin();
      puff(c.x, c.y - 6, "#ffd21f", 8);
      if (!cur) speak(["l_" + L]);
      const k = num("coins") + 1;
      if (k % 10 === 0 && !ready()) {
        save({ coins: k, charge: Math.min(NEED, charge() + 1) });
        sfx.win();
        if (ready()) {
          rehot();
          grum = null;
          speak(["v_gate"]);
        }
      } else save({ coins: k });
      hud();
    }
  if (flying) return;
  const no = () => {
    if (Date.now() - bumped > 5000) {
      bumped = Date.now();
      sfx.boing();
      speak(["v_grass"]);
    }
  };
  for (let k = 0; k < NR - 1; k++)
    if (k !== 5 && lvl() <= k && near(GX[k], -(k + 1) * RH + 5, 9)) {
      if (ready() && lvl() === k && k !== 11) return enter(() => spell());
      no();
    }
  if (near(130, CASTLE.y + 4, 15) && hero.y < CASTLE.y + 13) {
    if (lvl() >= 6) return through({ x: 130, y: -6 * RH - 78 }, "u");
    if (ready()) return enter(() => duel("king"));
    no();
  }
  if (near(130, -6 * RH - 66, 7) && face === "d" && moving) return through({ x: 130, y: CASTLE.y + 20 }, "d");
  if (lvl() === 11 && near(LAIR.x, LAIR.y + 8, 20)) {
    if (ready()) return enter(() => duel("dragon"));
    no();
  }
  if (lvl() === NR - 1 && near(PEAK.x, PEAK.y + 8, 22)) {
    if (ready()) return enter(giant);
    no();
  }
}
async function through(p, f) {
  inWorld = false;
  moving = false;
  sfx.gate();
  const w = $("#white");
  w.style.transition = "opacity .3s";
  w.style.opacity = 1;
  await new Promise((r) => setTimeout(r, 350));
  hero = p;
  face = f;
  cam = null;
  goWorld();
  w.style.opacity = 0;
}
const coinL = (c) => {
  const k = ORDER.slice(0, knownCount(c.r));
  return k[(c.i * 7 + 3) % k.length];
};

// ---- drawing
function paint(t, dt) {
  const D = Math.min(2, devicePixelRatio || 1),
    W = innerWidth,
    H = innerHeight;
  if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) {
    cv.width = Math.round(W * D);
    cv.height = Math.round(H * D);
  }
  const u = U(),
    vw = W / u / 2,
    vh = H / u / 2,
    tx = vw * 2 > RW ? RW / 2 : Math.max(vw - 3, Math.min(RW + 3 - vw, hero.x)),
    ty = Math.max(-NR * RH - 8 + vh, Math.min(8 - vh, hero.y - 7));
  if (!cam) cam = { x: tx, y: ty };
  const f = 1 - Math.exp(-dt * 7);
  cam.x += (tx - cam.x) * f;
  cam.y += (ty - cam.y) * f;
  cx.setTransform(D * u, 0, 0, D * u, D * (W / 2 - cam.x * u), D * (H / 2 - cam.y * u));
  const T = cam.y - vh,
    B = cam.y + vh,
    L = cam.x - vw,
    R = cam.x + vw;
  for (let k = NR - 1; k >= 0; k--) {
    const b = -k * RH + (k ? 6 : 40),
      a = -(k + 1) * RH - (k === NR - 1 ? 60 : 0);
    if (b < T || a - 6 > B) continue;
    const p = (REG[k].fill ??= ((q) => (q.setTransform(new DOMMatrix().scale(44 / 512)), q))(cx.createPattern(REG[k].pat, "repeat")));
    cx.fillStyle = p;
    cx.beginPath();
    cx.moveTo(-90, b);
    cx.lineTo(-90, a);
    for (let x = -90; x <= RW + 90; x += 6) cx.lineTo(x, a + Math.sin(x * 0.21) * 1.6 + Math.sin(x * 0.09 + k) * 2);
    cx.lineTo(RW + 90, b);
    cx.fill();
  }
  cx.lineCap = cx.lineJoin = "round";
  const way = () => {
    cx.beginPath();
    cx.moveTo(...WAY[0]);
    for (let i = 1; i < WAY.length - 1; i++)
      cx.quadraticCurveTo(...WAY[i], (WAY[i][0] + WAY[i + 1][0]) / 2, (WAY[i][1] + WAY[i + 1][1]) / 2);
    cx.lineTo(...WAY.at(-1));
  };
  for (let k = region(B); k <= region(T); k++) {
    cx.save();
    cx.beginPath();
    cx.rect(-90, -(k + 1) * RH, RW + 180, RH + (k ? 0 : 40));
    cx.clip();
    way();
    cx.lineWidth = 17;
    cx.strokeStyle = REG[k].e;
    cx.stroke();
    cx.lineWidth = 14.4;
    cx.strokeStyle = REG[k].p;
    cx.stroke();
    cx.restore();
  }
  if (T < -2 * RH && B > -3 * RH) {
    cx.save();
    cx.beginPath();
    cx.rect(-90, -3 * RH, RW + 200, RH);
    cx.clip();
    for (const [o, c] of [
      [-3, "#fff6d5"],
      [Math.sin(t * 0.0012) * 1.4 - 0.6, "#fff"],
      [Math.sin(t * 0.0012) * 1.4 + 1.2, "#27b9f2"],
      [14, "#169fdb"],
    ]) {
      cx.fillStyle = c;
      cx.beginPath();
      cx.moveTo(RW + 100, -3 * RH);
      for (let y = -3 * RH; y <= -2 * RH + 3; y += 4) cx.lineTo(seaX(y) + o + (o > 0 ? Math.sin(y * 0.3 + t * 0.002) * 0.5 : 0), y);
      cx.lineTo(RW + 100, -2 * RH);
      cx.fill();
    }
    cx.strokeStyle = "#ffffffaa";
    cx.lineWidth = 1;
    for (let i = 0; i < 16; i++) {
      const y = -2 * RH - 10 - i * 11,
        x = 228 + ((i * 37) % 30) + Math.sin(t * 0.001 + i) * 3;
      cx.beginPath();
      cx.moveTo(x, y);
      cx.quadraticCurveTo(x + 3, y - 2, x + 6, y);
      cx.quadraticCurveTo(x + 9, y + 2, x + 12, y);
      cx.stroke();
    }
    cx.restore();
  }
  for (const w of WATER) {
    if (w.y + w.ry < T || w.y - w.ry > B) continue;
    const e = (a, b, c) => {
      cx.fillStyle = c;
      cx.beginPath();
      cx.ellipse(w.x, w.y + b, w.rx + a, w.ry + a, 0, 0, 7);
      cx.fill();
    };
    e(1.6, 0, "#23304a");
    e(0.6, 0, "#ffffff66");
    e(-0.4, 0.5, w.c);
    cx.strokeStyle = "#ffffff99";
    cx.lineWidth = 0.9;
    for (let i = 0; i < 4; i++) {
      const x = w.x - w.rx * 0.5 + i * w.rx * 0.3 + Math.sin(t * 0.0012 + i * 2) * 2,
        y = w.y - w.ry * 0.35 + ((i * 5) % w.ry) * 0.7;
      cx.beginPath();
      cx.moveTo(x, y);
      cx.quadraticCurveTo(x + w.rx * 0.09, y - 1.4, x + w.rx * 0.18, y);
      cx.stroke();
    }
  }
  const list = [],
    see = (o) => o.y > T - 2 && o.y - 50 < B && o.x > L - 24 && o.x < R + 24;
  for (const o of THINGS) if (o.s && see(o)) list.push(o);
  if (see(TREE)) list.push({ ...TREE, k: "tree" });
  if (see(PEAK)) list.push({ ...PEAK, k: "peak" });
  if (rob) list.push({ x: rob.x, y: rob.y + (rob.st === "come" ? 6 : 2), k: "rob" });
  for (const p of PATCH) if (see(p)) list.push({ x: p.x, y: p.y, k: "patch", p });
  for (const o of STATIONS)
    if (o.r <= lvl() && openKind(o) && see(o) && (live(o) || o.s === "chest")) list.push({ x: o.x, y: o.y, k: "station", o });
  if (see(LAIR)) list.push({ ...LAIR, k: "lair" });
  for (let k = 0; k < NR - 1; k++)
    if (k !== 5 && see({ x: GX[k], y: -(k + 1) * RH })) list.push({ x: GX[k], y: -(k + 1) * RH, k: "gate", g: k });
  if (see({ x: 130, y: CASTLE.y - 20 })) list.push({ ...CASTLE, k: "castle" });
  for (const c of COINS) if (!gone.has(c.i) && c.r <= lvl() && see(c)) list.push({ x: c.x, y: c.y, k: "coin", c });
  if (!flying)
    followers().forEach((l, i) => {
      const q = mate(i);
      list.push({ x: q.x, y: q.y - 0.1 - i * 0.01, k: "mate", l, i, m: q });
    });
  if (grum) list.push({ x: grum.x, y: grum.y, k: "grum" });
  list.push({ x: hero.x, y: hero.y, k: "hero" });
  list.sort((a, b) => a.y - b.y);
  for (const o of list) if (!(flying && o.k === "hero")) thing(o, t);
  if (flying) thing({ x: hero.x, y: hero.y, k: "hero" }, t);
  bits = bits.filter((b) => (b.t += dt) < 0.55);
  for (const b of bits) {
    cx.globalAlpha = 1 - b.t / 0.55;
    cx.fillStyle = b.c;
    cx.beginPath();
    cx.arc(b.x + b.vx * b.t, b.y + b.vy * b.t + 22 * b.t * b.t, b.s * (1 - b.t), 0, 7);
    cx.fill();
  }
  cx.globalAlpha = 1;
  cx.setTransform(D, 0, 0, D, 0, 0);
  weather(t, dt, W, H, u);
  guide(t, W, H, u);
}
const put = (s, x, y, w, sx = 1, sy = 1, a = 0) => {
  const i = SPR[s],
    h = (w * i.height) / i.width;
  cx.save();
  cx.translate(x, y);
  if (a) cx.rotate(a);
  cx.scale(sx, sy);
  cx.drawImage(i, -w / 2, -h, w, h);
  cx.restore();
  return h;
};
const shade = (x, y, w) => {
  cx.fillStyle = "#1b2a4a2e";
  cx.beginPath();
  cx.ellipse(x, y - 0.4, w, w * 0.32, 0, 0, 7);
  cx.fill();
};
function thing(o, t) {
  const tm = t * 0.001;
  if (!o.k) {
    shade(o.x, o.y, o.w * 0.36);
    const hide = o.solid === 5 && hero.y < o.y && hero.y > o.y - o.w * 0.95 && Math.abs(hero.x - o.x) < o.w * 0.42;
    if (hide) cx.globalAlpha = 0.5;
    put(o.s, o.x, o.y, o.w, 1, 1 + Math.sin(tm * 1.3 + o.x) * 0.008);
    cx.globalAlpha = 1;
    return;
  }
  if (o.k === "patch") {
    const h = hot.includes(o.p),
      q = h ? Math.max(0, Math.sin(tm * 4 + o.x)) * Math.sin(tm * 26) * 0.07 : 0;
    if (!h) cx.globalAlpha = 0.9;
    put("grass" + o.p.r, o.x, o.y + 3, 25, 1, 1 + (h ? Math.abs(q) * 0.8 : 0), q);
    cx.globalAlpha = 1;
    if (h) {
      const y = o.y - 22 - Math.abs(Math.sin(tm * 5 + o.x)) * 2.5;
      // eyes in the grass: somebody is there. (A yellow dot looked like a coin.)
      const blink = Math.sin(tm * 1.7 + o.x) > 0.96 ? 0.15 : 1;
      for (const side of [-3.1, 3.1]) {
        cx.fillStyle = "#fff";
        cx.strokeStyle = "#23304a";
        cx.lineWidth = 0.9;
        cx.beginPath();
        cx.ellipse(o.x + side, y + 9, 2.7, 3.3 * blink, 0, 0, 7);
        cx.fill();
        cx.stroke();
        cx.fillStyle = "#23304a";
        cx.beginPath();
        cx.ellipse(o.x + side + Math.sin(tm * 0.9 + o.x) * 0.8, y + 9.6, 1.3, 1.7 * blink, 0, 0, 7);
        cx.fill();
      }
    }
    return;
  }
  if (o.k === "gate") {
    const open = lvl() > o.g,
      r = ready() && lvl() === o.g;
    if (r) {
      cx.fillStyle = "#7ffcff";
      for (let i = 0; i < 3; i++) {
        cx.globalAlpha = 0.16 + 0.08 * Math.sin(tm * 5);
        cx.beginPath();
        cx.ellipse(o.x, o.y - 15, 22 + i * 4, 20 + i * 4, 0, 0, 7);
        cx.fill();
      }
      cx.globalAlpha = 1;
    } else if (!open) cx.globalAlpha = 1;
    put(open ? "gateopen" : "gate", o.x, o.y, 38);
    if (!open && !r) {
      cx.globalAlpha = 0.32;
      cx.fillStyle = "#33405a";
      cx.beginPath();
      cx.roundRect(o.x - 9.5, o.y - 24.5, 19, 23.5, [9, 9, 0, 0]);
      cx.fill();
      cx.globalAlpha = 1;
    }
    return;
  }
  if (o.k === "castle") {
    shade(o.x, o.y, 40);
    put("castle", o.x, o.y, o.w);
    if (lvl() >= 6) {
      cx.globalAlpha = 0.75 + 0.2 * Math.sin(tm * 4);
      cx.fillStyle = "#fff2a0";
      cx.beginPath();
      cx.roundRect(o.x - 14.5, o.y - 30, 29, 29.5, [14, 14, 0, 0]);
      cx.fill();
      cx.globalAlpha = 1;
    }
    return;
  }
  if (o.k === "tree") {
    shade(o.x, o.y, 17);
    put("treehouse", o.x, o.y, o.w, 1, 1 + Math.sin(tm) * 0.006);
    return;
  }
  if (o.k === "peak") {
    shade(o.x, o.y, 20);
    const a = Math.sin(tm * 2);
    put(num("win:giant") ? "giant_joy" : "giant", o.x, o.y, 52, 1 + a * 0.015, 1 - a * 0.015);
    return;
  }
  if (o.k === "rob") {
    const a = Math.sin(tm * 13),
      y = o.y - 13 - (rob.rest > 0 ? -5 : 0) + Math.sin(tm * 4) * 1.5;
    shade(o.x, o.y - 2, 7);
    if (rob.rest > 0) put("raven", o.x, o.y - 1, 20, rob.flip ? -1 : 1, 1);
    else put("raven_fly", o.x, y + 9, 29, rob.flip ? -1 : 1, 1 + a * 0.1);
    if (rob.st === "flee") {
      const bx = o.x + (rob.flip ? 1 : -1) * 7,
        by = y - 14;
      cx.fillStyle = "#fff";
      cx.strokeStyle = "#23304a";
      cx.lineWidth = 0.9;
      cx.beginPath();
      cx.arc(bx, by - 3, 7, 0, 7);
      cx.fill();
      cx.stroke();
      const i = SPR[rob.L],
        h = 10,
        w = (h * i.width) / i.height;
      cx.drawImage(i, bx - w / 2, by - 8, w, h);
    }
    return;
  }
  if (o.k === "lair") {
    shade(o.x, o.y, 17);
    const a = Math.sin(tm * 3);
    put(num("dragon") ? "d_out" : "d_idle", o.x, o.y, 44, 1 + a * 0.02, 1 - a * 0.02);
    return;
  }
  if (o.k === "station") {
    const s = kindOf(o.o),
      on = live(o.o) && !ready(),
      y = o.y,
      j = on ? Math.abs(Math.sin(tm * 3 + o.x)) * 1.5 : 0;
    shade(o.x, y, 8);
    if (s === "balloon") {
      for (const [d, q, c] of [
        [-6, -17, "#ff5a5a"],
        [6, -18, "#2f9bff"],
        [0, -23, "#ffb02e"],
      ]) {
        const bx = o.x + d + Math.sin(tm * 1.6 + d) * 0.8,
          by = y + q - j;
        cx.strokeStyle = "#23304a";
        cx.lineWidth = 0.6;
        cx.beginPath();
        cx.moveTo(o.x, y - 1);
        cx.quadraticCurveTo(o.x + d * 0.4, y - 8, bx, by + 6.5);
        cx.stroke();
        cx.fillStyle = c;
        cx.lineWidth = 1;
        cx.beginPath();
        cx.ellipse(bx, by, 5.4, 6.6, 0, 0, 7);
        cx.fill();
        cx.stroke();
        cx.fillStyle = "#fff9";
        cx.beginPath();
        cx.ellipse(bx - 1.9, by - 2.4, 1.2, 1.9, 0.5, 0, 7);
        cx.fill();
      }
    } else if (s === "memory" || s === "rhyme") {
      for (const d of s === "memory" ? [-5, 5] : [0]) {
        cx.save();
        cx.translate(o.x + d, y - 9 - j);
        cx.rotate(d * 0.03);
        cx.fillStyle = "#fffdf3";
        cx.strokeStyle = "#23304a";
        cx.lineWidth = 1;
        cx.beginPath();
        cx.roundRect(s === "memory" ? -6 : -9, -9, s === "memory" ? 12 : 18, 17, 3);
        cx.fill();
        cx.stroke();
        cx.fillStyle = s === "memory" ? "#e5402b" : "#7a35d8";
        cx.font = "700 13px Andika";
        cx.textAlign = "center";
        cx.fillText(s === "memory" ? (d < 0 ? "A" : "a") : "♪♫", 0, 5);
        cx.restore();
      }
    } else if (s === "race" || s === "drum" || s === "octo" || s === "ghost" || s === "twist" || s === "slide" || s === "frame" || s === "look" || s === "letter" || s === "ear" || s === "line")
      put(
        s === "race" ? "hoop" : s === "twist" ? "rune" : s === "slide" ? "slideway" : s === "look" ? "lantern" : s === "letter" ? "sign" : s === "ear" ? "shell" : s === "line" ? "torch" : s,
        o.x,
        y - (s === "ghost" ? 3 + j : 0),
        s === "octo" ? 25 : s === "ghost" ? 18 : 21,
        1,
        1 + Math.sin(tm * 3 + o.x) * 0.03,
      );
    else
      put(
        s === "chest" ? (live(o.o) ? "chest" : "chestopen") : s,
        o.x,
        y - (s === "egg" ? 0 : 0),
        s === "sign" ? 21 : 20,
        1,
        1,
        s === "egg" && on ? Math.sin(tm * 9) * 0.05 * Math.max(0, Math.sin(tm * 1.5)) : 0,
      );
    if (o.o && wantsSums() && live(o.o) && brings(o.o)) {
      cx.fillStyle = "#fff27a";
      cx.strokeStyle = "#23304a";
      cx.lineWidth = 1;
      cx.beginPath();
      cx.arc(o.x + 8, o.y - 21, 4.6, 0, 7);
      cx.fill();
      cx.stroke();
      cx.fillStyle = "#23304a";
      cx.fillRect(o.x + 5.4, o.y - 21.7, 5.2, 1.4);
      cx.fillRect(o.x + 7.3, o.y - 23.6, 1.4, 5.2);
    }
    if (on) {
      const q = y - (s === "balloon" ? 35 : s === "sign" || s === "octo" ? 29 : s === "ghost" ? 25 : 23) - j;
      cx.save();
      cx.translate(o.x, q);
      cx.rotate(tm * 1.2);
      cx.fillStyle = "#fff";
      cx.strokeStyle = "#23304a";
      cx.lineWidth = 0.8;
      cx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5,
          l = i % 2 ? 1.7 : 4;
        cx[i ? "lineTo" : "moveTo"](Math.sin(a) * l, -Math.cos(a) * l);
      }
      cx.closePath();
      cx.fillStyle = "#ffe14d";
      cx.fill();
      cx.stroke();
      cx.restore();
    }
    return;
  }
  if (o.k === "coin") {
    const y = o.y - 3 - Math.abs(Math.sin(tm * 2.4 + o.x)) * 1.6,
      w = 8.4;
    shade(o.x, o.y, 3);
    put("coin", o.x, y, w);
    cx.fillStyle = "#6b4300";
    cx.font = "700 5.600px Andika";
    cx.textAlign = "center";
    cx.fillText(label(coinL(o.c)), o.x, y - 2.3);
    return;
  }
  if (o.k === "mate" && PALS.includes(o.l)) {
    const go = o.m.go || 0,
      b = Math.abs(Math.sin((o.m.way || 0) * 0.3)),
      w = { raven: 15, octo: 17, ghost: 15, giant: 21 }[o.l],
      fl = o.l === "ghost" ? 3 + Math.sin(tm * 2.4) * 1.2 : 0;
    shade(o.x, o.y, 6);
    put(PALPIC[o.l], o.x, o.y - fl - b * 1.8 * go, w, 1, 1 + go * (b - 0.5) * 0.07 + (1 - go) * Math.sin(tm * 3) * 0.02);
    return;
  }
  if (o.k === "mate") {
    const s = singing[o.l] && t - singing[o.l] < 900,
      go = o.m.go || 0,
      beat = Math.abs(Math.sin((o.m.way || 0) * 0.32)),
      j = s ? Math.abs(Math.sin(tm * 14)) * 4 : beat * 2.4 * go,
      sq = go * (beat - 0.5) * 0.09 + (1 - go) * Math.sin(tm * 3 + o.i) * 0.02;
    shade(o.x, o.y, 4.6);
    const w = o.l === "i" ? 7.5 : o.l === "l" ? 9.5 : 12;
    const h = put(o.l, o.x, o.y - j, w, 1 - sq, 1 + sq);
    if (evo(o.l)) put("crown", o.x + (w * (INFO[o.l].cx - 50)) / 100, o.y - j - h * (1 - INFO[o.l].cy / 100) + 1, w * 0.36);
    return;
  }
  if (o.k === "grum") {
    shade(o.x, o.y, 9);
    const a = Math.sin(tm * (grum.mad ? 13 : 7));
    put("g_idle", o.x, o.y - Math.abs(a) * 1.3, grum.mad ? 25 : 22, 1 + a * 0.03, 1 - a * 0.03, a * 0.05);
    if (grum.mad) {
      cx.fillStyle = "#e5402b";
      cx.font = "700 11px Andika";
      cx.textAlign = "center";
      cx.fillText("!", o.x, o.y - 27 - Math.abs(a) * 2);
    }
    return;
  }
  if (flying) {
    const f = flip ? -1 : 1,
      b = Math.sin(tm * 5) * 1.6,
      y = o.y - 20 + b;
    cx.fillStyle = "#1b2a4a33";
    cx.beginPath();
    cx.ellipse(o.x, o.y, 11, 3.5, 0, 0, 7);
    cx.fill();
    cx.save();
    cx.translate(o.x, y);
    cx.scale(f, 1);
    put("d_fly", 0, 8, 44, 1, 1 + Math.sin(tm * 10) * 0.05);
    put(look_("sit"), 0.5, -1, 15);
    cx.restore();
    return;
  }
  const q = Math.floor(phase) % 4,
    row = face === "d" ? 0 : face === "u" ? 2 : 1,
    fr = row === 1 ? q : [0, 1, 2, 1][q],
    lift = moving && q % 2 ? 1 : 0;
  shade(o.x, o.y, 5.2);
  const br = moving ? 0 : Math.sin(tm * 3) * 0.012;
  put(look_("w" + row + (moving ? fr : 1)), o.x, o.y + 0.6 - lift, 16.3, (row === 1 && flip ? -1 : 1) * (1 - br), 1 + br);
}
function weather(t, dt, W, H, u) {
  const k = region(hero.y),
    r = REG[k],
    fall = k === 3 ? 1 : k === 4 || k === 5 || k === 6 || k === 11 || k === 12 || k === 15 ? -1 : 0.35;
  while (air.length < 34) air.push({ x: Math.random(), y: Math.random(), v: 0.5 + Math.random(), c: Math.random() });
  cx.globalAlpha = k === 3 ? 0.95 : 0.7;
  for (const a of air) {
    a.y += dt * fall * a.v * 0.09;
    a.x += dt * Math.sin(t * 0.0008 * a.v + a.c * 9) * 0.03;
    if (a.y > 1.02) a.y = -0.02;
    if (a.y < -0.02) a.y = 1.02;
    if (k !== 3 && a.c > 0.6) continue;
    cx.fillStyle = r.fx[Math.floor(a.c * 99) % r.fx.length];
    cx.beginPath();
    cx.ellipse(
      a.x * W,
      a.y * H,
      u * (k === 3 ? 0.9 : 0.65) * a.v,
      u * (k < 2 ? 0.35 : k === 3 ? 0.9 : 0.65) * a.v,
      a.c * 6 + t * 0.001 * a.v,
      0,
      7,
    );
    cx.fill();
  }
  cx.globalAlpha = 1;
}
// an arrow at the screen's edge to where something waits
function guide(t, W, H, u) {
  if (!inWorld) return;
  let g = null,
    c = "#ffd21f";
  const r = region(hero.y);
  const d = (o) => Math.hypot(o.x - hero.x, o.y - hero.y);
  if (flying) return;
  if (rob?.st === "flee") {
    c = "#ff5a4d";
    g = { x: rob.x, y: rob.y - 10 };
  } else if (ready()) {
    c = "#3fe9ff";
    const k = Math.min(r, lvl());
    g =
      k === 5
        ? { x: 130, y: CASTLE.y - 12 }
        : k === 11 && lvl() === 11
          ? { x: LAIR.x, y: LAIR.y - 12 }
          : k === NR - 1
            ? { x: PEAK.x, y: PEAK.y - 12 }
            : { x: GX[k], y: -(k + 1) * RH - 10 };
  } else {
    const st = STATIONS.filter((o) => o.r === r && live(o)),
      fresh_ = st.filter((o) => (o.s === "any" ? !num("did:" + kindOf(o)) : NEEDS[o.s] === r && !num("did:" + o.s))),
      pool = wantsSums() && st.some(brings) ? st.filter(brings) : lacking() && hot.length ? hot : known().every(n) && fresh_.length ? fresh_ : hot.length ? [...hot, ...(known().every(n) ? st : [])] : st;
    for (const h of pool) if (!g || d(h) < d(g)) g = h;
  }
  if (!g) return;
  const x = W / 2 + (g.x - cam.x) * u,
    y = H / 2 + (g.y - cam.y) * u,
    m = u * 11,
    top = u * 24;
  if (x > m && x < W - m && y > top && y < H - m) return;
  const a = Math.atan2(y - H / 2, x - W / 2),
    px = Math.max(m, Math.min(W - m, x)),
    py = Math.max(top, Math.min(H - m, y)),
    b = Math.sin(t * 0.008) * u * 1.5;
  cx.save();
  cx.translate(px + Math.cos(a) * b, py + Math.sin(a) * b);
  cx.rotate(a);
  cx.scale(u, u);
  cx.fillStyle = c;
  cx.strokeStyle = "#23304a";
  cx.lineWidth = 1.2;
  cx.lineJoin = "round";
  cx.beginPath();
  cx.moveTo(8, 0);
  cx.lineTo(0, -7);
  cx.lineTo(0, -3);
  cx.lineTo(-7, -3);
  cx.lineTo(-7, 3);
  cx.lineTo(0, 3);
  cx.lineTo(0, 7);
  cx.closePath();
  cx.fill();
  cx.stroke();
  cx.restore();
}
let pt = 0;
function tick(t) {
  const dt = Math.min(0.05, (t - pt) / 1000);
  pt = t;
  if (hero && SPR.grass5 && world.classList.contains("on")) {
    if (inWorld) step(dt);
    if (!flying) follow(dt);
    paint(t, dt);
  }
  requestAnimationFrame(tick);
}
// nobody has to be told how to begin: until something has been caught, a hand shows where to tap
function showHand() {
  const e = $("#firsthand"),
    on_ = inWorld && !moving && cam && !team().length && hot.length && !flying;
  e.hidden = !on_;
  if (!on_) return;
  const g = hot.reduce((a, b) => (Math.hypot(b.x - hero.x, b.y - hero.y) < Math.hypot(a.x - hero.x, a.y - hero.y) ? b : a));
  e.style.left = Math.max(30, Math.min(innerWidth - 40, innerWidth / 2 + (g.x - cam.x) * U())) + "px";
  e.style.top = Math.max(90, Math.min(innerHeight - 90, innerHeight / 2 + (g.y - 6 - cam.y) * U())) + "px";
}
setInterval(showHand, 200);
async function enter(f) {
  inWorld = false;
  moving = false;
  hush();
  sfx.alert();
  const w = $("#white");
  w.style.transition = "opacity .12s";
  for (let i = 0; i < (calm ? 0 : 2); i++) {
    w.style.opacity = 0.9;
    await new Promise((r) => setTimeout(r, 130));
    w.style.opacity = 0;
    await new Promise((r) => setTimeout(r, 130));
  }
  f();
}

// ---- the second land's games. Each is a thing standing in the world; each pays gems for the gate.
const spellable = () => readable(PLAYWORDS, known().filter(n), cap(), 6).map((p) => p.w);
const SYL = SYLLABLES;
const NEEDS = { balloon: 6, chest: 7, egg: 8, get sign() { return NUM ? 9 : 3; } }; // signs come early for letters: reading short words is the point; // the region that brings each game in
// the letters he takes for this one come first among the wrong ones
const mixKey = (L, x) => "mix:" + L + (NUM ? "_" : "") + x;
const near_ = (L) =>
  big(L)
    ? nearBig(+L, lvl(), numSet().max)
    : known()
    .filter((x) => x !== L && !big(x) && n(x) && !twins(x, L))
    .map((x) => [x, num(mixKey(L, x)) + num(mixKey(x, L)) + (NUM ? 2 / Math.abs(L - x) : 0) + Math.random() * 2])
    .sort((a, b) => b[1] - a[1])
    .map((x) => x[0]);
const wanted = () => {
  const k = known().filter(n);
  return pick(k.flatMap((L) => Array(1 + 2 * Math.min(3, num("due:" + L)) + (big(L) ? 2 : 0) + (rusty(S, L, dayNo()) ? 3 : 0)).fill(L)));
};
// what a game really added is what gets celebrated afterwards
let paid = 0;
const pay = (k) => {
  const was = charge();
  save({ charge: Math.min(NEED, was + k) });
  paid = charge() - was;
};
const say1 = (key, ...more) => (num("did:" + key) > 1 ? more : ["v_" + (key === "sign" ? "read" : key), ...more]);
const did = (key) => save({ ["did:" + key]: num("did:" + key) + 1 });
function slip(L, x) {
  if (NUM && +x === swapped(+L)) mark("dreh", false);
  save({ ["miss:" + L]: num("miss:" + L) + 1, ["due:" + L]: Math.min(3, num("due:" + L) + 1), [mixKey(L, x)]: num(mixKey(L, x)) + 1 });
}
async function cheers(c, gems, word) {
  gems = Math.min(gems, paid);
  paid = 0;
  sfx.win();
  save({ coins: num("coins") + 5 });
  confetti(80);
  const e = document.createElement("div");
  e.className = "won";
  e.innerHTML = Array(gems).fill('<i class="gem on"></i>').join("") + (gems ? "" : `<img src="${src("coin")}">`);
  $(".scene.on").append(e);
  await c.say(200, ...word);
  await c.wait(500);
  e.remove();
  goWorld();
}
const PLAY = {
  balloon() {
    scene("pop", async (c) => {
      const L = wanted(),
        others = near_(L).slice(0, 4),
        box = $("#sky");
      let waits = 0,
        slips = 0,
        lane = 0,
        got = 0,
        on = true,
        poke = Date.now();
      box.innerHTML = "";
      const bar = () => ($("#pops").innerHTML = Array.from({ length: 6 }, (_, i) => star(i < got)).join(""));
      bar();
      $("#hear4").onclick = () => {
        poke = Date.now();
        c.say("l_" + L);
      };
      function fly() {
        const good = Math.random() < 0.45 || !others.length,
          x = good ? L : pick(others),
          low = !NUM && evo(x) && Math.random() < 0.5,
          b = document.createElement("button"),
          col = pick(["#ff5a5a", "#ffb02e", "#35c26b", "#2f9bff", "#b06cf0", "#ff7ac0"]);
        b.className = "balloon" + (good && waits > 1 ? " glow" : "");
        b.style.setProperty("--c", col);
        b.style.left = 14 + ((lane = (lane + 1 + ((Math.random() * 2) | 0)) % 4) * 72) / 3 + "%"; // four lanes, so that none hides another
        b.innerHTML = glyph(x, low);
        b.setAttribute("aria-label", x);
        box.append(b);
        const T = 7600 + Math.random() * 2200,
          a = b.animate(
            [
              { transform: "translate(-50%,0)" },
              { transform: `translate(calc(-50% + ${(Math.random() - 0.5) * 16}vmin),-65vh)`, offset: 0.5 },
              { transform: "translate(-50%,-135vh)" },
            ],
            { duration: T, easing: "linear" },
          );
        a.onfinish = () => b.remove();
        b.onpointerdown = async () => {
          if (!on || b.dead) return;
          poke = Date.now();
          if (x === L) {
            b.dead = 1;
            a.pause();
            got++;
            bar();
            tone(700, 0, 0.05, "square", 0.12);
            tone(1200, 0.03, 0.06, "square", 0.08);
            b.classList.add("bang");
            setTimeout(() => b.remove(), 260);
            if (got >= 6) {
              on = false;
              did("balloon");
              if (!slips) right(L);
              pay(1);
              await c.wait(300);
              box.innerHTML = "";
              return cheers(c, 1, [pick(["v_super", "v_great"]), "l_" + L]);
            }
            if (!cur) c.say("l_" + L);
          } else {
            slip(L, x);
            slips++;
            waits++;
            b.dead = 1;
            setTimeout(() => (b.dead = 0), 900);
            sfx.boing();
            b.classList.add("no");
            setTimeout(() => b.classList.remove("no"), 650);
            await c.say("l_" + x, 250, "l_" + L);
          }
        };
      }
      await c.wait(300);
      (async () => {
        await c.wait(500);
        while (on) {
          fly();
          await c.wait(820);
        }
      })();
      await c.say(...say1("balloon", "l_" + L, 300, "l_" + L));
      while (on) {
        await c.wait(1000);
        if (on && Date.now() - poke > 6000) {
          poke = Date.now();
          waits++;
          await c.say("l_" + L);
        }
      }
    });
  },
  chest() {
    if (NUM) {
      const { row, gap } = makeRow(lvl(), numSet().max);
      return spell({ kind: "chest", w: row, gap, pic: "" });
    }
    const ws = spellable().filter((w) => w.length > 2 && w !== PLAY.w),
      w = (PLAY.w = pick(ws.length ? ws : ["mama"]));
    spell({
      kind: "chest",
      w,
      pic: PICS[w],
      gap: pick(
        [...sounds(w)].map((x, i) => i).filter((i, _, all) => !isMute(sounds(w), i) && sounds(w)[i] !== sounds(w)[i + 1]),
      ),
    });
  },
  egg() {
    if (NUM) {
      const L = pick(known().filter((x) => +x > 1)),
        t = makeTask(+L, Math.max(3, lvl()), { ...numSet(), minus: false }, { sum: true });
      if (!t.op) return PLAY.egg();
      return spell({ kind: "egg", w: [...tokens(t), "=", L], gap: 4, pic: taskPile(t, randomThing()), skill: skillOf(t), way: way(t) });
    }
    const k = known().filter(n),
      s = SYL.filter((x) => x !== PLAY.s && buf["s_" + x] && [...x].every((c) => k.includes(c))),
      f = s.filter((x) => !num("egg:" + x)),
      w = (PLAY.s = pick(f.length ? f : s.length ? s : ["ma"]));
    spell({ kind: "egg", w, pic: "" });
  },
  // a written word, three pictures: nobody says the word until he has read it
  sign() {
    if (NUM) return numberSign();
    scene("read", async (c) => {
      const ws = spellable(),
        w = pick(ws.filter((x) => x !== PLAY.r && x.length < 7)),
        near = shuffle(ws.filter((x) => x !== w)).sort((a, b) => lookAlike(w, b) - lookAlike(w, a)).slice(0, 2), // alike to the end, so that the first letter is not enough
        code = sounds(w),
        alone = lvl() >= 5; // from here on the child reads by itself first; the sounds come when it taps or waits
      PLAY.r = w;
      let busy = true,
        miss = 0,
        poke = Date.now();
      const line = $("#line"),
        row = $("#cards");
      $("#post").src = src("sign");
      line.innerHTML = [...code].map((x, i) => `<button class="rl${isMute(code, i) ? " mute" : ""}" data-i="${i}">${letterOf(code, i)}</button>`).join("");
      row.innerHTML = shuffle([w, ...near])
        .map((x) => `<button class="pcard" data-w="${x}">${PICS[x]}</button>`)
        .join("");
      const blend = async () => {
        poke = Date.now();
        for (const b of line.children) {
          b.classList.add("sing");
          setTimeout(() => b.classList.remove("sing"), 900);
          if (isMute(code, +b.dataset.i)) continue; // a letter without a sound of its own only lights up
          await c.tell(soundAt(code, +b.dataset.i));
        }
      };
      $("#hear5").onclick = () => {
        if (!busy) blend();
      };
      for (const b of line.children)
        b.onclick = () => {
          if (!busy) {
            poke = Date.now();
            b.classList.add("sing");
            setTimeout(() => b.classList.remove("sing"), 700);
            c.say(soundAt(code, +b.dataset.i));
          }
        };
      for (const b of row.children)
        b.onclick = async () => {
          if (busy) return;
          busy = true;
          poke = Date.now();
          const x = b.dataset.w;
          if (x === w) {
            b.classList.add("yes");
            did("sign");
            if (!miss) mark("lesen", true);
            save({ ["read:" + w]: 1 });
            pay(2);
            for (const l of line.children) l.classList.add("sing");
            await c.say((buf["x_" + w] ? "x_" : "w_") + w, 200);
            return cheers(c, 2, ["v_right", "w_" + w]);
          }
          if (!miss++) mark("lesen", false);
          sfx.boing();
          b.classList.add("no");
          setTimeout(() => {
            b.classList.remove("no");
            b.classList.add("dim");
            busy = false;
          }, 700);
          if (miss > 1) row.querySelector(`[data-w="${w}"]`).classList.add("hintc");
          await c.tell("w_" + x, 150, "v_oops");
          await blend();
        };
      busy = false;
      (async () => {
        await c.tell(300, ...say1("sign", 200));
        if (!alone) await blend();
      })();
      for (;;) {
        await c.wait(1000);
        if (!busy && Date.now() - poke > (alone ? 8000 : 11000)) blend();
      }
    });
  },
};
// a digit or a sum on the sign, below three things to choose from: as many as it says, or the right result
function numberSign() {
  scene("read", async (c) => {
    const L = pick(known().filter((x) => n(x) && x !== PLAY.r)) ?? "1",
      t = makeTask(+L, lvl(), numSet(), { sum: Math.random() < 0.6, weight }),
      w = tokens(t),
      what = randomThing(),
      near = near_(L).slice(0, 2),
      line = $("#line"),
      row = $("#cards");
    PLAY.r = L;
    let busy = true,
      miss = 0,
      poke = Date.now();
    $("#post").src = src("sign");
    line.innerHTML = w.map((x) => `<button class="rl">${glyph(x, false)}</button>`).join("");
    row.innerHTML = shuffle([L, ...near]).map((x) => `<button class="pcard" data-w="${x}">${pile(+x, what, { square: true })}</button>`).join("");
    const tell = async () => {
      poke = Date.now();
      for (const [i, b] of [...line.children].entries()) {
        b.classList.add("sing");
        setTimeout(() => b.classList.remove("sing"), 900);
        await c.tell(soundOf(w[i]));
      }
    };
    $("#hear5").onclick = line.onclick = () => !busy && tell();
    for (const b of row.children)
      b.onclick = async () => {
        if (busy) return;
        busy = true;
        poke = Date.now();
        const x = b.dataset.w;
        if (x === L) {
          b.classList.add("yes");
          did("sign");
          if (!miss) mark(skillOf(t), true);
          pay(2);
          return cheers(c, 2, ["v_right", ...w.map(soundOf), ...(t.op ? ["l_gleich", "l_" + L] : [])]);
        }
        miss++;
        slip(L, x);
        if (miss === 1) mark(skillOf(t), false);
        sfx.boing();
        b.classList.add("no");
        setTimeout(() => {
          b.classList.remove("no");
          b.classList.add("dim");
          busy = false;
        }, 700);
        if (miss > 1) row.querySelector(`[data-w="${L}"]`).classList.add("hintc");
        await c.tell("l_" + x, 150, "v_oops", ...way(t));
        await tell();
      };
    busy = false;
    (async () => {
      await c.tell(300, ...say1("sign", 200));
      await tell();
    })();
    for (;;) {
      await c.wait(1000);
      if (!busy && Date.now() - poke > 11000) tell();
    }
  });
}
function party(line) {
  scene("party", async (c) => {
    $("#dance").innerHTML = shuffle(team())
      .slice(0, 15)
      .map((L, i) => `<div style="animation-delay:${-i * 0.13}s">${mon(L)}</div>`)
      .join("");
    $("#pfab").src = src(look_("cheer"));
    $("#pdra").src = src("d_out");
    const mum = WORD.mama?.photo;
    $("#pma").hidden = !mum;
    if (mum) $("#pma").src = photo(WORD.mama);
    const b = $("#pgo");
    b.hidden = true;
    b.onclick = () => (testing ? goWorld() : restScene());
    (async () => {
      const N = [523, 523, 784, 784, 880, 880, 784, 0, 698, 698, 659, 659, 587, 587, 523, 0];
      for (let r = 0; r < 4; r++)
        for (const f of N) {
          if (f) {
            tone(f, 0, 0.2, "triangle", 0.07);
            tone(f / 2, 0, 0.18, "square", 0.02);
          }
          await c.wait(230);
        }
    })();
    (async () => {
      for (let i = 0; i < 9; i++) {
        confetti(60);
        await c.wait(1300);
      }
    })();
    await c.wait(600);
    await c.say(line || praise("v_party"));
    await c.wait(1500);
    b.hidden = false;
  });
}

// ---- which letter: unmet first, then those missed and those caught least, never twice in a row
let invited = null; // a Lautling that asked for a visit on the map
function next() {
  if (invited && known().includes(invited)) {
    const L = invited;
    invited = null;
    return L;
  }
  const k = known(),
    fresh = k.find((L) => !n(L));
  if (fresh) return fresh;
  if (lacking() && lacking() !== last) return lacking();
  const c = k.filter((L) => L !== last).map((L) => [L, 1 + 2 * num("due:" + L) + Math.max(0, 3 - n(L)) + (big(L) ? 2 : 0) + (n(L) < 2 ? 6 : 0) + (rusty(S, L, dayNo()) ? 4 : 0)]);
  let r = Math.random() * c.reduce((a, x) => a + x[1], 0);
  for (const [L, w] of c) if ((r -= w) < 0) return L;
  return c[0][0];
}

// ---- encounter
function encounter(L) {
  last = L;
  scene("fight", async (c) => {
    const first = !n(L),
      opts = first ? [L] : shuffle([L, ...near_(L).slice(0, lvl() ? 2 : 1)]);
    let busy = false,
      miss = 0,
      poke = Date.now();
    const wild = $("#wild"),
      bush = $("#bush"),
      balls = $("#balls");
    $("#card").className = "";
    bush.className = "at";
    bush.style.display = first ? "none" : "";
    wild.className = "at hid";
    wild.innerHTML = mon(L, first ? false : evo(L));
    balls.innerHTML = opts
      .map((o) => `<button class="ball" data-o="${o}" style="--c:${(INFO[o] ?? INFO[10]).c}" aria-label="Kugel ${o}"><b>${glyph(o, evo(o) && !big(o))}</b></button>`)
      .join("");
    // Numbers: the things to count stand above the bush until the Zahling wears its crown; then the ear must do.
    const many = NUM && (first || !evo(L) || (big(L) && Math.random() < 0.5)),
      what = randomThing(),
      show = (k) => {
        let e = $("#many");
        if (!e) $("#fight").append((e = Object.assign(document.createElement("div"), { id: "many" })));
        e.hidden = k == null;
        e.innerHTML = k == null ? "" : pile(k, what);
      };
    show(many && !first ? +L : null);
    async function countUp() {
      for (let i = L === "0" ? 0 : 1; i <= +L; i++) {
        show(i);
        await c.say("l_" + i);
      }
    }
    const cry = () => {
      poke = Date.now();
      if (many && !first && !miss) return c.say("v_howmany");
      if (!first) {
        bush.classList.remove("shake");
        void bush.offsetWidth;
        bush.classList.add("shake");
      }
      return c.say("l_" + L);
    };
    $("#hear").onclick = () => {
      if (!busy) cry();
    };
    bush.onclick = wild.onclick = $("#hear").onclick;
    balls.querySelectorAll(".ball").forEach((b) => {
      let s = null;
      b.onpointerdown = (e) => {
        if (busy) return;
        s = [e.clientX, e.clientY];
        b.setPointerCapture(e.pointerId);
      };
      b.onpointermove = (e) => {
        if (!s || busy) return;
        if (Math.hypot(e.clientX - s[0], e.clientY - s[1]) > 45) s[2] = true;
        b.style.transform = `translate(${e.clientX - s[0]}px,${e.clientY - s[1]}px)`;
      };
      b.onpointerup = b.onpointercancel = (e) => {
        if (!s) return;
        const d = e.clientY - s[1],
          back = s[2] && Math.hypot(e.clientX - s[0], d) < 30; // picked up and put back
        s = null;
        if (e.type === "pointercancel" || d > 40 || back) {
          b.style.transform = "";
          return;
        }
        toss(b);
      };
    });
    async function toss(b) {
      if (busy) return;
      busy = true;
      hush();
      const o = b.dataset.o,
        r = b.getBoundingClientRect(),
        from = b.style.transform || "translate(0,0)";
      b.style.transform = "";
      const q = b.getBoundingClientRect(),
        dx = innerWidth / 2 - (q.left + q.width / 2),
        dy = innerHeight * 0.4 - (q.top + q.height / 2);
      b.classList.remove("hint");
      sfx.fly();
      b.style.zIndex = 30;
      const hit = `translate(${dx}px,${dy}px) scale(.55) rotate(720deg)`;
      await b.animate(
        [
          { transform: from },
          { transform: `translate(${dx * 0.6}px,${dy - innerHeight * 0.12}px) scale(.8) rotate(400deg)`, offset: 0.6 },
          { transform: hit },
        ],
        { duration: 620, easing: "ease-out", fill: "forwards" },
      ).finished;
      if (!c.on()) return;
      if (o === L) return got(b, dx, dy);
      miss++;
      save({
        ["miss:" + L]: num("miss:" + L) + 1,
        ["due:" + L]: Math.min(3, num("due:" + L) + 1),
        [mixKey(L, o)]: num(mixKey(L, o)) + 1,
      });
      sfx.boing();
      await b.animate([{ transform: hit }, { transform: "translate(0,0)" }], { duration: 450, easing: "ease-in" }).finished;
      b.getAnimations().forEach((a) => a.cancel());
      b.style.zIndex = "";
      if (!c.on()) return;
      b.classList.add("hint");
      await c.say("l_" + o);
      b.classList.remove("hint");
      await c.say(200, "v_again");
      busy = false;
      if (miss > 1) balls.querySelector(`[data-o="${L}"]`).classList.add("hint");
      await cry();
    }
    async function got(b, dx, dy) {
      show(null);
      bush.classList.add("open");
      wild.classList.remove("hid");
      balls.querySelectorAll(".ball").forEach((x) => x !== b && (x.style.opacity = 0));
      await c.say(first ? 150 : 300, "l_" + L);
      wild.classList.add("suck");
      sfx.fly();
      await c.wait(480);
      b.getAnimations().forEach((a) => a.cancel());
      const y = dy + innerHeight * 0.12,
        p = `translate(${dx}px,${y}px) scale(.75)`;
      b.style.setProperty("--p", p);
      b.style.transform = p;
      await b.animate([{ transform: `translate(${dx}px,${dy}px) scale(.55)` }, { transform: p }], {
        duration: 300,
        easing: "cubic-bezier(.5,0,1,1)",
      }).finished;
      for (let i = 0; i < 3; i++) {
        await c.wait(330);
        b.classList.remove("wob");
        void b.offsetWidth;
        b.classList.add("wob");
        sfx.tick();
      }
      await c.wait(600);
      sfx.win();
      confetti();
      const was = n(L);
      if (!today.includes(L)) today.push(L);
      save({
        ["n:" + L]: was + 1,
        charge: Math.min(NEED, charge() + 1),
        rest: Math.max(0, num("rest") - 1),
        ...(miss || first ? {} : settled(S, L, dayNo())),
      });
      const ev = was + 1 === 3,
        card = $("#card"),
        draw = (e) => {
          card.innerHTML = `<div><div class="row">${mon(L, e)}<div class="letter">${glyph(L, e)}</div></div><div class="stars">${[1, 2, 3].map((i) => star(i <= was + 1, i === was + 1)).join("")}</div></div>`;
        };
      draw(was >= 3);
      card.className = "on";
      await c.say(250, was % 2 ? pick(["v_super", "v_great"]) : "v_caught", 150);
      sing(card.querySelector(".mon"));
      await c.say("l_" + L, 250);
      if (ev) {
        sfx.evo();
        card.querySelector(".mon").classList.add("flash");
        card.querySelector(".letter").classList.add("flash");
        await c.say("v_evo");
        draw(true);
        confetti(60);
        sfx.win();
        await c.say(200, "v_evo2", 200);
        sing(card.querySelector(".mon"));
        await c.say("l_" + L, 300);
      }
      goWorld();
    }
    await c.wait(300);
    if (first) {
      wild.classList.remove("hid");
      await c.say("v_new", 250);
      if (NUM) await countUp();
      await cry();
      await c.wait(250);
      if (busy) return;
      await cry();
      if (!busy) balls.firstChild.classList.add("hint");
      if (!busy) await c.say("v_throw");
    } else {
      if (Math.random() < 0.4 || num("miss:" + L) + n(L) < 2) await c.say("v_who", 100);
      if (!busy) await cry();
      if (!busy) await c.wait(350);
      if (!busy) await cry();
    }
    for (;;) {
      await c.wait(1000);
      if (!busy && Date.now() - poke > 6500) await cry();
    }
  });
}

// ---- the gate: build the word from monsters
function spell(o = {}) {
  scene("spell", async (c) => {
    const kind = o.kind || "gate",
      gate = o.w ? null : gateWord(lvl()),
      word = NUM ? "" : o.w || gate.w,
      w = NUM || o.kind === "egg" ? o.w || gate.w : sounds(word),
      pic = o.w ? o.pic : gate.pic,
      myName = !!gate?.name,
      mute = (i) => !NUM && isMute(w, i),
      gap = o.gap ?? gate?.gap ?? -1,
      lead = NUM && gap >= 0 ? (gate?.say ?? w.slice(0, gap).map(soundOf)) : null, // a sum or a row is read out up to the gap: never the answer
      snd = lead ? lead : NUM ? w.map(soundOf) :
        kind === "egg"
          ? ["s_" + w, 300, "s_" + w]
          : buf["x_" + word]
            ? ["x_" + word, 250, "w_" + word]
            : [...[...w].map((x, i) => (mute(i) ? 0 : soundAt(w, i))).filter(Boolean), 250, "w_" + word];
    let at = Math.max(0, gap),
      busy = true,
      miss = 0,
      poke = Date.now();
    const need = [...new Set(w)],
      extra = shuffle(known().filter((L) => !need.includes(L) && n(L) && !need.some((x) => soundsSame(x, L)))).slice(0, Math.max(0, Math.min(4, need.length + 1) - need.length)),
      opts =
        gap >= 0
          ? [w[gap], ...near_(w[gap]).slice(0, 2)]
          : kind === "egg"
            ? [
                ...need,
                ...near_(w[0])
                  .filter((x) => !need.includes(x))
                  .slice(0, 2),
              ]
            : [...need, ...extra],
      G0 = kind === "gate" ? "gate" : kind,
      G1 = kind === "gate" ? "gateopen" : kind === "chest" ? "chestopen" : "egg";
    $("#sgate").className = "at " + kind;
    $("#pic").className = kind + (NUM ? " num" : "");
    document.querySelectorAll("#guest,.heart").forEach((e) => e.remove());
    $("#sgate").innerHTML = `<img src="${src(G0)}">`;
    $("#pic").innerHTML = pic;
    $("#pic").style.display = NUM ? (pic && helped() ? "" : "none") : kind === "egg" ? "none" : "";
    const slots = $("#slots"),
      tray = $("#tray");
    slots.innerHTML = [...w]
      .map((x, i) => (gap >= 0 && i !== gap ? `<div class="slot full${/[+−=]/.test(x) ? " op" : ""}">${NUM ? glyph(x, false) : letterOf(w, i)}</div>` : '<div class="slot"></div>'))
      .join("");
    tray.innerHTML = shuffle(opts)
      .map((L) => `<button class="tile" data-l="${L}">${mon(L)}${cap_(L)}</button>`)
      .join("");
    let waits = 0;
    const sound = () => {
        poke = Date.now();
        const s = slots.children[at];
        s?.classList.remove("ring");
        void s?.offsetWidth;
        s?.classList.add("ring");
        return c.say(...(lead ?? (kind === "gate" && !NUM && lvl() >= 2 && !miss && !waits ? ["w_" + word] : [soundAt(w, at)])));
      },
      ask = sound;
    // Two moments he can tell apart: "that one is right" (chime, green, the monsters rest), then, after a pause, "and the
    // next one?" (a question mark, the monsters wake, "Hör gut zu!", the sound). A tap during the question answers it.
    let turn = 0;
    slots.style.setProperty("--n", w.length);
    const rest = (on) => tray.classList.toggle("rest", on),
      question = async (intro) => {
        const me = ++turn;
        waits = 0;
        [...slots.children].forEach((s, i) => {
          s.classList.toggle("now", i === at);
          if (i === at) s.innerHTML = "<b>?</b>";
        });
        rest(false);
        tray
          .querySelectorAll(".tile")
          .forEach((b, i) =>
            b.animate([{ translate: "0 0" }, { translate: "0 -3.5vmin", offset: 0.4 }, { translate: "0 0" }], {
              duration: 420,
              delay: i * 90,
              easing: "ease-out",
            }),
          );
        sfx.ask();
        poke = Date.now();
        busy = false;
        await c.wait(350);
        if (busy || me !== turn) return;
        await c.tell(...(intro ?? [me > 1 && at > 0 ? "v_next" : "v_listen", 250]));
        if (busy || me !== turn) return;
        await sound();
      };
    // hints, everywhere: the next letter's sound at once and again while he waits, then the right monster glows
    const glow = () => {
      const g = tray.querySelector(`[data-l="${w[at]}"]`);
      if (g) g.classList.add("hintt");
    };
    const hand = () => {
      const s = slots.children[at]?.getBoundingClientRect(),
        t = tray.getBoundingClientRect();
      if (!s) return;
      const e = document.createElement("div");
      e.className = "hand";
      e.textContent = "👆";
      $("#spell").append(e);
      const x = s.left + s.width / 2,
        y0 = t.top + t.height * 0.45,
        y1 = s.top + s.height * 0.6;
      e.animate(
        [
          { transform: `translate(${innerWidth / 2}px,${y0}px)`, opacity: 0 },
          { transform: `translate(${innerWidth / 2}px,${y0}px)`, opacity: 1, offset: 0.2 },
          { transform: `translate(${innerWidth / 2}px,${y0}px) scale(.8)`, opacity: 1, offset: 0.32 },
          { transform: `translate(${x}px,${y1}px)`, opacity: 1, offset: 0.8 },
          { transform: `translate(${x}px,${y1}px)`, opacity: 0 },
        ],
        { duration: 1900, easing: "ease-in-out" },
      ).onfinish = () => e.remove();
    };
    $("#pic").onclick = () => {
      if (!busy) {
        poke = Date.now();
        c.say(...snd);
      }
    };
    $("#sgate").onclick = () => {
      if (!busy && kind !== "gate") {
        poke = Date.now();
        c.say(...snd);
      }
    };
    $("#hear2").onclick = () => {
      if (!busy) ask();
    };
    tray.querySelectorAll(".tile").forEach(
      (b) =>
        (b.onclick = async () => {
          if (busy) return;
          poke = Date.now();
          const L = b.dataset.l;
          tray.querySelectorAll(".hintt").forEach((x) => x.classList.remove("hintt"));
          turn++;
          if (L !== w[at]) {
            miss++;
            slip(w[at], L);
            if (miss === 1) mark(gate?.skill ?? o.skill, false, helped());
            const mine = turn;
            busy = true;
            sfx.boing();
            b.classList.add("no");
            setTimeout(() => {
              b.classList.remove("no");
              if (mine === turn) busy = false;
            }, 700);
            waits = 0;
            if (NUM && pic) $("#pic").style.display = "";
            if (miss > 1) glow();
            await c.tell("l_" + L, 150, "v_again");
            if ((gate ?? o).way?.length) return c.tell(...(gate ?? o).way);
            await sound();
            return;
          }
          busy = true;
          if (!miss) mark(gate?.skill ?? o.skill, true, helped());
          miss = 0;
          const s = slots.children[at],
            f = b.getBoundingClientRect(),
            t = s.getBoundingClientRect(),
            g = b.cloneNode(true);
          g.style.cssText = `position:fixed;left:${f.left}px;top:${f.top}px;width:${f.width}px;z-index:30`;
          document.body.append(g);
          sfx.fly();
          await g.animate(
            [
              { transform: "none" },
              {
                transform: `translate(${t.left + t.width / 2 - f.left - f.width / 2}px,${t.top + t.height / 2 - f.top - f.height / 2}px) scale(.6)`,
              },
            ],
            { duration: 380, easing: "ease-in-out" },
          ).finished;
          g.remove();
          if (!c.on()) return;
          s.innerHTML = NUM || kind === "egg" ? glyph(L, false) : letterOf(w, at);
          s.classList.remove("now", "ring");
          s.classList.add("full", "good");
          at = gap >= 0 ? w.length : at + 1;
          sfx.right();
          rest(true);
          await c.wait(320);
          await c.say(NUM || kind === "egg" ? "l_" + L : soundAt(w, gap >= 0 ? gap : at - 1));
          if (at < w.length) {
            await c.wait(750);
            s.classList.remove("good");
            return question();
          }
          await c.wait(600);
          tray.innerHTML = "";
          slots.querySelectorAll(".good").forEach((x) => x.classList.remove("good"));
          await c.wait(300);
          for (let i = 0; i < w.length; i++) {
            slots.children[i].classList.add("sing");
            await c.say(mute(i) ? 180 : NUM ? soundOf(w[i]) : soundAt(w, i));
            slots.children[i].classList.remove("sing");
          }
          [...slots.children].forEach((x, i) => setTimeout(() => x.classList.add("sing"), i * 120));
          await c.say(150, ...snd, 250);
          sfx.gate();
          $("#sgate").classList.add("flash");
          await c.wait(900);
          $("#sgate").classList.remove("flash");
          $("#sgate").innerHTML = `<img src="${src(G1)}">`;
          $("#pic").style.display = "none";
          confetti(80);
          if (kind === "chest") {
            did("chest");
            pay(2);
            return cheers(c, 2, ["v_treasure"]);
          }
          if (kind === "egg") {
            $("#sgate").innerHTML = `<div class="baby">${NUM ? mon(w[gap], false) : mon(w[0], false) + mon(w[1], false)}</div>`;
            did("egg");
            if (!NUM) save({ ["egg:" + w]: 1 });
            pay(1);
            return cheers(c, 1, ["v_hatch", 150, NUM ? "l_" + w[gap] : "s_" + w]);
          }
          if (gate?.photo || myName) {
            const g = document.createElement("img");
            g.id = "guest";
            g.src = myName ? src(look_("cheer")) : gate.photo;
            if (myName) g.classList.add("fab");
            $("#spell").append(g);
            g.animate([{ transform: "scale(.1)" }, { transform: "scale(1.15) rotate(6deg)", offset: 0.7 }, { transform: "none" }], {
              duration: 700,
              easing: "ease-out",
            });
            g.animate([{ rotate: "-5deg" }, { rotate: "5deg" }], {
              duration: 420,
              iterations: Infinity,
              direction: "alternate",
              delay: 700,
            });
            for (let i = 0; i < 14; i++) {
              const k = document.createElement("img");
              k.className = "heart";
              k.src = src("heart");
              $("#spell").append(k);
              const a = (i / 14) * 6.28;
              k.animate(
                [
                  { transform: "scale(0)", opacity: 1 },
                  { transform: `translate(${Math.cos(a) * 38}vmin,${Math.sin(a) * 30 - 8}vmin) scale(1)`, opacity: 1, offset: 0.6 },
                  { transform: `translate(${Math.cos(a) * 44}vmin,${Math.sin(a) * 34 - 24}vmin) scale(.6)`, opacity: 0 },
                ],
                { duration: 1900, delay: 300 + i * 70, fill: "both", easing: "ease-out" },
              ).onfinish = () => k.remove();
            }
            await c.say(500, myName ? praise("v_name") : "w_" + word, 700);
          }
          const L0 = knownCount(lvl());
          save({ lvl: lvl() + 1, charge: 0, ...(NUM ? {} : { ["word:" + word]: count(word) + 1 }) });
          const more = knownCount(lvl()) > L0;
          await c.say("v_open");
          await c.wait(300);
          $("#white").style.transition = "opacity .5s";
          $("#white").style.opacity = 1;
          await c.wait(550);
          {
            const k = lvl();
            hero = birth(k);
            face = "u";
            cam = null;
          }
          const on_ = () => goWorld(more ? ["v_new", "v_grass"] : ["v_grass"]);
          testing ? on_() : restScene(on_);
          $("#white").style.opacity = 0;
        }),
    );
    await c.wait(300);
    question([...(kind === "gate" ? [lvl() < 1 ? "v_spell" : 200] : say1(kind, 300)), ...snd, 400]); // answers count while it is still talking
    for (;;) {
      await c.wait(1000);
      if (!busy && at < w.length && Date.now() - poke > 6500) {
        poke = Date.now();
        if (++waits > 1) glow();
        else hand();
        await ask();
      }
    }
  });
}

// ---- the fight: Grummel hurls a picture, the Lautling its word starts with knocks it back
function duel(mode) {
  const king = mode === "king",
    dra = mode === "dragon",
    rav = mode === "raven";
  scene("duel", async (c) => {
    const BOSS_HP = king ? 14 : dra ? 9 : rav ? 4 : 8;
    let hp = BOSS_HP,
      combo = 0,
      p = 0,
      hold = true,
      busy = true,
      miss = 0,
      slow = 1,
      rd = 0,
      L = null,
      w = null,
      prev = null,
      first = dra || (!rav && !num("wins"));
    const read = dra && !NUM; // the dragon throws words to read; in the number game sums like the others
    const READ = read ? spellable().filter((x) => sounds(x).length < 6) : [],
      team = read ? READ : (NUM ? wellKnown() : [...ORDER]).filter((L) => n(L) && (NUM ? !(rav && numSet().minus && +L >= topAt(lvl(), numSet().max)) : START_WORDS[L])),
      boss = $("#boss"),
      boy = $("#boy"),
      bub = $("#bub"),
      tray = $("#dtray"),
      T = (king ? 13 : dra ? 24 : 17 - Math.min(6, num("pace"))) * (pal() === "octo" ? 1.35 : 1); // faster only for a child that answers fast
    let redo = null, task = null, again_ = false;
    const face = (k, cl = "") => {
      boss.className = "at " + cl + (king ? " king" : "");
      boss.innerHTML = `<img src="${src(rav ? { idle: "raven", throw: "raven", hit: "raven_hit", out: "raven_hit" }[k] : (dra ? "d_" : "g_") + k)}">`;
    };
    const bars = () => {
      $("#bar i").style.transform = `scaleX(${Math.max(0, hp) / BOSS_HP})`;
      $("#combo").innerHTML = [0, 1, 2].map((i) => star(i < combo)).join("");
    };
    const at = (e) => {
      const b = e.getBoundingClientRect();
      return [b.left + b.width / 2, b.top + b.height / 2];
    };
    const pos = () => {
      const a = at(boss),
        z = at(boy),
        q = p;
      a[0] -= boss.offsetWidth * 0.62;
      return [a[0] + (z[0] - a[0]) * q, a[1] - innerHeight * 0.05 + (z[1] - a[1]) * q - Math.sin(q * Math.PI) * innerHeight * 0.13];
    };
    const draw = () => {
      const [x, y] = pos();
      bub.style.transform = `translate(${x}px,${y}px) scale(${0.75 + 0.4 * p}) rotate(${Math.sin(performance.now() / 260) * 7}deg)`;
    };
    const spelled = () => [...sounds(w)].map((x, i) => (isMute(sounds(w), i) ? 0 : soundAt(sounds(w), i))).filter(Boolean),
      word = () => c.say(...(read ? spelled() : W_(w)));
    face("idle");
    boy.className = "at";
    boy.innerHTML = `<img src="${src(look_("back"))}">`;
    bub.className = "gone";
    tray.innerHTML = "";
    $("#slime").classList.remove("go");
    bars();
    $("#hear3").innerHTML = EAR;
    $("#hear3").onclick = bub.onclick = () => {
      if (!busy) word();
    };
    let pt = performance.now();
    (function loop(t) {
      if (!c.on()) return;
      const dt = Math.min(0.05, (t - pt) / 1000);
      pt = t;
      if (!hold && !busy) {
        p += (dt / T) * slow;
        if (p >= 1) {
          p = 0.86;
          wait_();
        }
      }
      if (!bub.classList.contains("gone")) draw();
      requestAnimationFrame(loop);
    })(pt);
    async function round() {
      const me = ++rd;
      miss = 0;
      p = 0;
      hold = true;
      const o = team.filter((x) => x !== L),
        k = o.flatMap((x) => Array(1 + Math.min(3, num("due:" + x))).fill(x));
      const again = redo;
      again_ = !!again;
      redo = null;
      // now and then the same numbers once more, turned round or undone: 3 + 5, 5 + 3, 8 − 3
      const kin = NUM && !rav && !again && task?.[4] && Math.random() < 0.4 ? related(task[4], numSet().minus && lvl() >= 6) : null;
      L = again ? again.L : kin ? String(kin.result) : pick(k);
      const e = again ? again.e : kin ? puzzleOf(kin) : read
        ? [L, `<span class="fw">${[...sounds(L)].map((x, i) => letterOf(sounds(L), i).replace("0 0 100 100", "15 8 70 84")).join("")}</span>`]
        : pick(starts(L, rav ? "−" : undefined).filter((x) => x[0] !== prev));
      w = prev = e[0];
      task = e;
      tray.innerHTML = shuffle([L, ...(read ? shuffle(team.filter((x) => x !== L)) : near_(L)).slice(0, 2)])
        .map((x) => `<button class="tile${read ? " pball" : ""}" data-l="${x}">${read ? PICS[x] : mon(x)}${cap_(x)}</button>`)
        .join("");
      tray.querySelectorAll(".tile").forEach(grab);
      if (again) tray.querySelector(`[data-l="${L}"]`).classList.add("hintt"); // the same once more, with help
      face("idle");
      await c.wait(350);
      sfx.grr();
      face("throw");
      bub.innerHTML = e[1];
      bub.className = read ? "fire" : NUM ? "num" : "";
      sfx.fly();
      busy = false;
      await c.say(
        150,
        ...(read ? [...(first ? ["v_dragon"] : []), ...spelled()] : NUM ? [...(first ? [dra ? "v_dragon" : "v_how", 200] : kin ? ["v_know", 100] : []), ...W_(w)] : ["w_" + w, ...(first ? ["v_how", "w_" + w] : [350, "w_" + w])]),
      );
      first = false;
      if (again) help(bub);
      if (me === rd) hold = false;
      await c.wait(1200);
      if (me === rd && !busy) face("idle", "laugh");
    }
    function grab(b) {
      let s = null;
      b.onpointerdown = (e) => {
        if (busy) return;
        s = [e.clientX, e.clientY];
        b.setPointerCapture(e.pointerId);
      };
      b.onpointermove = (e) => {
        if (!s || busy) return;
        if (Math.hypot(e.clientX - s[0], e.clientY - s[1]) > 45) s[2] = true;
        b.style.transform = `translate(${e.clientX - s[0]}px,${e.clientY - s[1]}px)`;
      };
      b.onpointerup = b.onpointercancel = (e) => {
        if (!s) return;
        const d = e.clientY - s[1],
          back = s[2] && Math.hypot(e.clientX - s[0], d) < 30; // picked up and put back
        s = null;
        if (busy || e.type === "pointercancel" || d > 40 || back) {
          b.style.transform = "";
          return;
        }
        hurl(b);
      };
    }
    async function hurl(b) {
      busy = true;
      const x = b.dataset.l,
        from = b.style.transform || "none";
      b.style.transform = "";
      b.style.zIndex = 20;
      const a = at(b),
        q = pos(),
        dx = q[0] - a[0],
        dy = q[1] - a[1],
        hit = `translate(${dx}px,${dy}px) rotate(360deg) scale(.8)`;
      boy.classList.remove("toss");
      void boy.offsetWidth;
      boy.classList.add("toss");
      sfx.fly();
      const cry = (x === L ? c.say : c.tell)((read ? "w_" : "l_") + x);
      await b.animate([{ transform: from }, { transform: hit }], { duration: 430, easing: "ease-in", fill: "forwards" }).finished;
      if (!c.on()) return;
      if (x !== L) {
        miss++;
        combo = 0;
        bars();
        sfx.boing();
        if (!read) slip(L, x);
        if (miss === 1 && NUM) mark(task?.[2], false, task?.[5]);
        help(bub);
        face("hit"); // puzzled, not mocking
        await b.animate([{ transform: hit }, { transform: "none" }], { duration: 480, easing: "ease-out" }).finished;
        b.getAnimations().forEach((y) => y.cancel());
        b.style.zIndex = "";
        if (miss > (pal() === "ghost" ? 0 : 1)) tray.querySelector(`[data-l="${L}"]`).classList.add("hintt");
        hold = true; // no hurry while it explains
        busy = false;
        await cry;
        await c.tell(200, ...(read ? ["v_oops", ...spelled()] : NUM ? ["v_again", ...(task?.[3]?.length ? task[3] : W_(w))] : ["w_" + w, 250, "l_" + L]));
        hold = false;
        return;
      }
      rd++;
      combo = Math.min(3, combo + 1);
      const sup = combo === 3,
        dmg = (sup ? 3 : !read && !rav && evo(x) ? 2 : 1) + (pal() === "giant" ? 1 : 0);
      bub.classList.add("pop");
      const g = at(boss),
        h2 = `translate(${g[0] - a[0]}px,${g[1] - a[1]}px) rotate(900deg) scale(${sup ? 1.7 : 1})`;
      await b.animate([{ transform: hit }, { transform: h2 }], { duration: sup ? 380 : 260, easing: "ease-in", fill: "forwards" }).finished;
      if (!c.on()) return;
      hp -= dmg;
      if (!miss && !again_) save({ pace: Math.max(0, Math.min(6, num("pace") + (p < 0.4 ? 0.4 : -0.1))) });
      if (!miss && NUM && !again_) mark(task?.[2], true, task?.[5]);
      if (!miss && !read && !again_) right(L);
      if (read && !again_) mark("lesen", !miss);
      face("hit", "hurt");
      (sup ? sfx.power : sfx.hit)();
      const d = $("#duel");
      d.classList.remove("quake");
      void d.offsetWidth;
      d.classList.add("quake");
      impact(...g, sup);
      if (!read) strike(x, ...g, sup);
      if (sup) confetti(50);
      bars();
      bub.className = "gone";
      await b.animate(
        [
          { transform: h2 },
          { transform: `translate(${(g[0] - a[0]) * 0.5}px,${-innerHeight * 0.75}px) rotate(500deg)`, offset: 0.5 },
          { transform: "none" },
        ],
        { duration: 650, easing: "ease-out" },
      ).finished;
      b.getAnimations().forEach((y) => y.cancel());
      await cry;
      if (hp <= 0) return win();
      await c.say(sup ? "v_power" : dmg > 1 ? "v_hit2" : "v_hit", 150);
      if (sup) {
        combo = 0;
        bars();
      }
      round();
    }
    function impact(x, y, big) {
      const e = document.createElement("div");
      e.className = "impact";
      e.style.left = x + "px";
      e.style.top = y + "px";
      e.innerHTML =
        '<svg viewBox="0 0 100 100"><path d="M50 2l9 26 24-14-10 26 25 8-24 12 12 25-26-9-9 23-10-23-26 11 11-26-24-12 26-9L18 14l24 13z" fill="#ffd21f" stroke="#23304a" stroke-width="3" stroke-linejoin="round"/><path d="M50 26l5 14 13-6-6 14 13 5-13 6 6 13-13-5-5 12-5-12-14 5 6-13-13-6 13-5-6-14 14 6z" fill="#fff"/></svg>';
      $("#duel").append(e);
      e.animate(
        [
          { transform: "scale(.2) rotate(-30deg)", opacity: 1 },
          { transform: `scale(${big ? 2 : 1.1}) rotate(10deg)`, opacity: 1, offset: 0.5 },
          { transform: `scale(${big ? 2.3 : 1.3}) rotate(20deg)`, opacity: 0 },
        ],
        { duration: 560, easing: "ease-out" },
      ).onfinish = () => e.remove();
    }
    // The bubble never bursts on a child that is still thinking: it stops, the right one glows, and the next ones fly slower.
    async function wait_() {
      hold = true;
      combo = 0;
      bars();
      slow *= 0.8;
      save({ pace: Math.max(0, num("pace") - 1.5) });
      if (!read && !again_) save({ ["due:" + L]: Math.min(3, num("due:" + L) + 1) });
      again_ = true; // solved with help from here on
      tray.querySelector(`[data-l="${L}"]`)?.classList.add("hintt");
      help(bub);
      await c.tell("v_wait", 200, ...(read ? spelled() : NUM ? (task?.[3]?.length ? task[3] : W_(w)) : ["w_" + w, 250, "l_" + L]));
    }
    async function win() {
      busy = true;
      face("out");
      sfx.win();
      confetti(110);
      tray.querySelectorAll(".mon").forEach((m, i) => setTimeout(() => sing(m), i * 150));
      boy.innerHTML = `<img src="${src(look_("cheer"))}">`;
      const was = lvl(),
        firstD = dra && !num("dragon");
      save(
        rav
          ? { coins: num("coins") + 10, charge: Math.min(NEED, charge() + 1) }
          : dra
            ? { dragon: num("dragon") + 1, lvl: Math.max(12, num("lvl")), charge: 0 }
            : king
              ? { king: num("king") + 1, lvl: Math.max(6, num("lvl")), rest: 3, charge: 0 }
              : { wins: num("wins") + 1, rest: 3, charge: Math.min(NEED, charge() + 2) },
      );
      if (rav) {
        rob = null;
        did("raven");
        await c.say(300, "v_gotit", 200);
        await befriend(c, "raven");
        await c.wait(300);
        return goWorld();
      }
      if (!dra) await c.say(300, "v_won");
      if (king) {
        confetti(150);
        sfx.evo();
        await c.say(200, "v_land");
        await c.wait(300);
        sfx.gate();
        $("#white").style.transition = "opacity .5s";
        $("#white").style.opacity = 1;
        await c.wait(600);
        hero = birth(6);
        look("u");
        cam = null;
        testing ? goWorld(["v_new"]) : restScene(() => goWorld(["v_new"]));
        $("#white").style.opacity = 0;
        return;
      }
      if (dra) {
        sfx.evo();
        confetti(150);
        await c.say(300, "v_tamed", 400);
        return party();
      }
      await c.wait(900);
      goWorld();
    }
    await c.wait(300);
    sfx.grr();
    await c.wait(700);
    round();
  });
}
$("#flyb").innerHTML = `<img src="${src("d_fly")}">`;
$("#flyb").onclick = () => {
  if (!inWorld) return;
  flying = !flying;
  goal = null;
  if (flying) {
    sfx.power();
    speak(["v_fly"]);
    grum = null;
  } else {
    hero.from = hero.y;
    hero.fx = null;
    for (let i = 0; i < 6; i++) keep(hero);
    fan();
    rehot();
    puff(hero.x, hero.y, "#fff", 8);
  }
  flyBtn();
};

// ---- more to do: friends, attacks, the thief, the kraken, the ghost, the giant, drum, rhymes, pairs, race, tree house
// New games come one at a time: the next kind shows up only once the one before it has been played (newer, in order).
const newer = () => [...(NUM ? [] : ["slide"]), "drum", ...(NUM ? [] : ["ear"]), ...(NUM ? ["look", "frame"] : []), "octo", "ghost", "memory", ...(NUM ? (numSet().max > 10 ? ["line"] : []) : ["rhyme"]), "race", ...(NUM ? (numSet().max > 20 ? ["twist"] : []) : ["letter"])],
  SINCE = { drum: 1, octo: 2, ghost: 3, memory: 4, rhyme: 4, race: 0, twist: 12, letter: 12, ear: 1, line: 9, slide: 1, look: 1, frame: 2 };
const openNew = () => {
  const o = [];
  for (const k of newer()) {
    if (k === "race" && !num("dragon")) break;
    if (lvl() < SINCE[k]) break;
    o.push(k);
    if (!num("did:" + k)) break;
  }
  return o;
};
const newPlays = () => newer().reduce((s, k) => s + num("did:" + k), 0);
// a place for "any" new game: the one not played yet stands at the region's first, the others take turns
// in late number places these bring the sums the gate waits for; the arrow leads there and they carry the same plus
const wantsSums = () => num("charge") >= NEED - 1 && !lacking() && !!sumsOpen();
const brings = (o) => ["octo", "sign", "egg", "frame"].includes(kindOf(o));
function kindOf(o) {
  if (o.s !== "any") return o.s;
  const u = openNew();
  if (!u.length) return null;
  const f = u.find((k) => !num("did:" + k));
  return f && o.j === 0 ? f : u[(o.i + newPlays()) % u.length];
}
const openKind = (o) => (o.s === "any" ? openNew().length > o.j : lvl() >= NEEDS[o.s]);
const RHYMES = RHYME_GROUPS.map((g) => g.filter((w) => PICS[w])).filter((g) => g.length > 1);
const bought = (k) => num("h:" + k);
// ---- what a Lautling does when it hits
const ATK = {
  m: ["❄️", 150],
  a: ["🍌", 420],
  s: ["💧", 620],
  o: ["🫧", 300],
  l: ["🧶", 260],
  i: ["✨", 880],
  n: ["💨", 120],
  e: ["💦", 340],
  f: ["🔥", 200],
  b: ["🍯", 240],
  h: ["🥕", 520],
  r: ["⚡", 980],
  u: ["🍃", 180],
  w: ["🌀", 280],
  k: ["🐾", 460],
  p: ["🪶", 700],
};
function strike(L, x, y, big) {
  const [s, f] = ATK[L] || ["⭐", 400];
  for (let i = 0; i < (big ? 26 : 14); i++) {
    const e = document.createElement("i");
    e.className = "atk";
    e.textContent = s;
    e.style.left = x + "px";
    e.style.top = y + "px";
    document.body.append(e);
    const a = Math.random() * 6.28,
      r = 12 + Math.random() * (big ? 46 : 26);
    e.animate(
      [
        { transform: "translate(-50%,-50%) scale(.3)", opacity: 1 },
        {
          transform: `translate(calc(-50% + ${Math.cos(a) * r}vmin),calc(-50% + ${Math.sin(a) * r}vmin)) scale(${big ? 1.7 : 1.2}) rotate(${Math.random() * 500 - 250}deg)`,
          opacity: 1,
          offset: 0.6,
        },
        {
          transform: `translate(calc(-50% + ${Math.cos(a) * r * 1.2}vmin),calc(-50% + ${Math.sin(a) * r * 1.2 + 16}vmin)) scale(.6) rotate(500deg)`,
          opacity: 0,
        },
      ],
      { duration: 650 + Math.random() * 350, easing: "ease-out" },
    ).onfinish = () => e.remove();
  }
  tone(f, 0, 0.18, "square", 0.07, f * 2.2);
  tone(f * 1.5, 0.08, 0.22, "triangle", 0.09, f * 0.6);
}
// throws a Lautling's tile at a point; back home when it was the wrong one
const centre = (e) => {
  const b = e.getBoundingClientRect();
  return [b.left + b.width / 2, b.top + b.height / 2];
};
async function throwTile(b, x, y, ok) {
  const a = centre(b),
    h = `translate(${x - a[0]}px,${y - a[1]}px) rotate(720deg) scale(1)`;
  b.style.zIndex = 30;
  sfx.fly();
  await b.animate([{ transform: "none" }, { transform: h }], { duration: 460, easing: "ease-in", fill: "forwards" }).finished;
  if (ok) {
    strike(b.dataset.l, x, y);
    sfx.hit();
  } else sfx.boing();
  b.animate(
    [
      { transform: h },
      { transform: `translate(${(x - a[0]) * 0.5}px,${-innerHeight * 0.5}px) rotate(300deg)`, offset: 0.5 },
      { transform: "none" },
    ],
    { duration: 560, easing: "ease-out" },
  ).finished.then(() => {
    b.getAnimations().forEach((q) => q.cancel());
    b.style.zIndex = "";
  });
}
// ---- friends: who is beaten once comes along, and helps
const PALS = ["raven", "octo", "ghost", "giant"],
  PALPIC = { raven: "raven", octo: "octo_joy", ghost: "ghost_joy", giant: "giant_joy" },
  PALHELP = { raven: "🪙", octo: "⏳", ghost: "💡", giant: "💪" };
const pal = () => PALS[num("pal") - 1];
async function befriend(c, k) {
  const first = !num("win:" + k);
  save({ ["win:" + k]: num("win:" + k) + 1, ...(first ? { pal: PALS.indexOf(k) + 1 } : {}) });
  if (!first) return;
  const e = document.createElement("div");
  e.className = "newpal";
  e.innerHTML = `<div><img src="${src(PALPIC[k])}"><b>${PALHELP[k]}</b></div>`;
  $(".scene.on").append(e);
  sfx.evo();
  confetti(90);
  await c.say(300, "v_joins", 300);
  await c.wait(700);
  e.remove();
}
const followers = () => {
  const t = team().filter((L) => !(rob && rob.st === "flee" && rob.L === L));
  return pal() ? [pal(), ...t] : t;
};
// ---- the thief: a raven snatches a Lautling and flies off with it through the region
let rob = null;
function thief(dt) {
  const reach = (x, y, v) => {
    const a = x - rob.x,
      b = y - rob.y,
      m = Math.hypot(a, b);
    if (m < v * dt + 0.5) return true;
    rob.x += (a / m) * v * dt;
    rob.y += (b / m) * v * dt;
    rob.flip = a < 0;
    return false;
  };
  if (rob.st === "come") {
    if (reach(hero.x, hero.y + 2, 95)) {
      rob.st = "flee";
      rob.rest = 0;
      rob.tx = null;
      rob.safe = 2.4;
      sfx.alert();
      puff(hero.x, hero.y - 8, "#2b2f5a", 10);
      speak(["v_raven"]);
    }
    return;
  }
  const r = region(hero.y);
  if (rob.safe > 0) rob.safe -= dt; // off he goes, too fast to catch at first
  if (rob.rest > 0) {
    rob.rest -= dt;
  } else if (rob.tx == null || reach(rob.tx, rob.ty, rob.safe > 0 ? 88 : 45)) {
    if (rob.tx != null) rob.rest = 1.1;
    const p = shuffle(PATCH.filter((q) => q.r === r)).sort(
      (a, b) => Math.hypot(b.x - hero.x, b.y - hero.y) - Math.hypot(a.x - hero.x, a.y - hero.y),
    )[(Math.random() * 3) | 0];
    rob.tx = p.x;
    rob.ty = p.y + 4;
  }
  if (!flying && !(rob.safe > 0) && Math.hypot(rob.x - hero.x, rob.y - hero.y) < 12) {
    enter(() => duel("raven"));
    return true;
  }
}
Object.assign(PLAY, {
  // things from the real room; no gems for it, or ticking off three times would open a gate without reading
  hunt() {
    inWorld = false;
    scene("hunt", (c) =>
      openHunt({ ...c, src, star: (on) => star(on), mon: (L) => mon(L, true, ""), sfx, confetti, adults, who: testing ? "test" : held.id, met: [...ORDER].filter((L) => n(L)), numbers: NUM, top: Math.min(10, topAt(lvl(), numSet().max)), today: dayNo(), first: num("did:hunt") < 2,
        example: (L) => {
          const w = pick(NUM ? [] : PLAYWORDS.filter((p) => startLetter(p.w) === L));
          return w ? { w: w.w, pic: PICS[w.w] } : null;
        },
        back: (f) => (goBack = f ?? (() => goWorld())),
        done: async () => {
          did("hunt");
          await cheers(c, 0, [pick(["v_super", "v_great"])]);
        },
      }),
    );
  },
  duo,
  pup,
  cake() {
    birthday({ age: 4, year: 0 }, () => goWorld());
  },
  ear() {
    // every word with a picture that can be sounded out, whether its letters are known or not
    const ws = PLAYWORDS.filter((p) => canSpell(p.w) && forEars(p.w) && p.level < 3).map((p) => p.w);
    scene("ear", (c) =>
      openEar({ ...c, src, star: (on) => star(on), sfx, mark, words: ws, pic: (w) => PICS[w], first: num("did:ear") < 2,
        done: async () => {
          did("ear");
          pay(2);
          await cheers(c, 2, [pick(["v_super", "v_great"])]);
        },
      }),
    );
  },
  line() {
    const top = topAt(lvl(), numSet().max);
    scene("line_", (c) =>
      openLine({ ...c, src, star: (on) => star(on), sfx, mark, top: top <= 10 ? 10 : top <= 20 ? 20 : 100, first: num("did:line") < 2,
        done: async () => {
          did("line");
          pay(2);
          await cheers(c, 2, [pick(["v_super", "v_great"])]);
        },
      }),
    );
  },
  letter() {
    const ws = spellable();
    if (ws.length < 5) return PLAY.sign();
    scene("letter", (c) =>
      openLetter({ ...c, src, star: (on) => star(on), sfx, mark, words: ws, pic: (w) => PICS[w], from: pick(team()), first: num("did:letter") < 2,
        read: (w) => save({ ["read:" + w]: 1 }),
        done: async () => {
          did("letter");
          pay(2);
          await cheers(c, 2, [pick(["v_super", "v_great"])]);
        },
      }),
    );
  },
  look() {
    scene("look", (c) =>
      openLook({ ...c, src, star: (on) => star(on), sfx, mark, top: topAt(Math.min(8, lvl()), numSet().max), first: num("did:look") < 2,
        done: async () => {
          did("look");
          pay(2);
          await cheers(c, 2, [pick(["v_super", "v_great"])]);
        },
      }),
    );
  },
  frame() {
    abacus(true);
  },
  slide() {
    const k = known().filter(n),
      all = SYL.filter((x) => buf["s_" + x] && [...x].every((c) => k.includes(c)));
    scene("slide", (c) =>
      openSlide({ ...c, src, star: (on) => star(on), sfx, slip, mark: (ok) => mark("rutsche", ok), syllables: all.length > 1 ? all : ["ma", "mo"], first: num("did:slide") < 2,
        done: async () => {
          did("slide");
          pay(2);
          await cheers(c, 2, [pick(["v_super", "v_great"])]);
        },
      }),
    );
  },
  twist() {
    scene("twist", (c) =>
      openTwist({ ...c, src, star: (on) => star(on), sfx, slip, hit: () => mark("dreh", true), first: num("did:twist") < 2,
        done: async () => {
          did("twist");
          pay(2);
          await cheers(c, 2, [pick(["v_super", "v_great"])]);
        },
      }),
    );
  },
  // four arms, four pictures: he takes aim at any of them, then throws the Lautling its word starts with
  octo() {
    scene("octo", async (c) => {
      const pool = shuffle(wellKnown()).sort((a, b) => num("due:" + b) - num("due:" + a)),
        ls = [];
      for (const L of pool) if (ls.length < 4 && !ls.some((x) => twins(x, L))) ls.push(L);
      const arms = shuffle(ls).map((L) => ({ L, w: pick(starts(L)), done: 0 })),
        body = $("#obody"),
        tray = $("#otray"),
        svg = $("#oarms"),
        P =
          NUM ? (innerWidth > innerHeight ? [[25, 30], [31, 55], [75, 30], [69, 55]] : [[20, 22], [20, 47], [80, 22], [80, 47]]) :
          innerWidth > innerHeight
            ? [
                [16, 26],
                [23, 60],
                [84, 42],
                [70, 64],
              ]
            : [
                [17, 20],
                [17, 48],
                [83, 24],
                [83, 48],
              ];
      let aim = 0,
        busy = true,
        miss = 0,
        poke = Date.now(),
        t0 = performance.now();
      const face = (k) => (body.innerHTML = `<img src="${src(k)}">`);
      face("octo");
      svg.setAttribute("viewBox", `0 0 ${innerWidth} ${innerHeight}`);
      $("#octo")
        .querySelectorAll(".arm")
        .forEach((e) => e.remove());
      arms.forEach((a, i) => {
        const b = (a.b = document.createElement("button"));
        b.className = "arm";
        b.innerHTML = a.w[1];
        b.style.left = P[i][0] + "%";
        b.style.top = P[i][1] + "%";
        b.onclick = () => {
          if (!busy && !a.done) target(i);
        };
        $("#octo").append(b);
      });
      tray.classList.remove("resting");
      tray.innerHTML = shuffle(ls)
        .map((L) => `<button class="tile" data-l="${L}">${mon(L)}${cap_(L)}</button>`)
        .join("");
      const word = () => {
          poke = Date.now();
          return c.say(...W_(arms[aim].w[0]), ...(NUM ? [] : [250, "w_" + arms[aim].w[0]]));
        },
        // the things to count for the arm the child is aiming at, large; in the arm itself there is only room for the sum
        panel = (a) => {
          const e = $("#octo .panel");
          e.innerHTML = a.b.querySelector("svg")?.outerHTML ?? "";
          e.hidden = !e.innerHTML;
        },
        target = (i) => {
          aim = i;
          miss = 0;
          $("#octo .panel").hidden = true;
          if (NUM && arms[i].w[5] !== false) panel(arms[i]);
          tray.querySelectorAll(".hintt").forEach((x) => x.classList.remove("hintt"));
          arms.forEach((a, j) => a.b.classList.toggle("aim", j === i));
          return word();
        };
      $("#hear6").onclick = () => {
        if (!busy) word();
      };
      (function draw(t) {
        if (!c.on()) return;
        const o = centre(body),
          u = Math.min(innerWidth, innerHeight) / 100;
        svg.innerHTML = arms
          .map((a, i) => {
            if (a.done) return "";
            const e = centre(a.b),
              w = Math.sin((t - t0) / 420 + i * 1.7) * u * 7,
              m = [(o[0] + e[0]) / 2 + w, (o[1] + e[1]) / 2 + u * 12 - Math.abs(w)],
              d = `M${o[0]} ${o[1] + u * 6}Q${m[0]} ${m[1]} ${e[0]} ${e[1]}`;
            return `<path d="${d}" stroke="#10131c" stroke-width="${u * 8.4}"/><path d="${d}" stroke="#ff8a2b" stroke-width="${u * 6.4}"/>`;
          })
          .join("");
        requestAnimationFrame(draw);
      })(t0);
      tray.querySelectorAll(".tile").forEach(
        (b) =>
          (b.onclick = async () => {
            if (busy) return;
            busy = true;
            poke = Date.now();
            const a = arms[aim],
              ok = b.dataset.l === a.L,
              [x, y] = centre(a.b),
              cry = (ok ? c.say : c.tell)("l_" + b.dataset.l);
            await throwTile(b, x, y, ok);
            if (!c.on()) return;
            if (!ok) {
              miss++;
              help(a.b);
                slip(a.L, b.dataset.l);
                if (miss === 1 && NUM) mark(a.w[2], false, a.w[5]);
              if (miss > 1) tray.querySelector(`[data-l="${a.L}"]`).classList.add("hintt");
              if (NUM) panel(a);
              busy = false;
              await cry;
              await c.tell(150, ...(NUM && a.w[3]?.length ? a.w[3] : W_(a.w[0])), ...(NUM ? [] : [250, "l_" + a.L]));
              return;
            }
            a.done = 1;
            tray.classList.add("resting");
            a.b.classList.add("bang");
            face("octo_hit");
            $("#octo").classList.remove("quake");
            void $("#octo").offsetWidth;
            $("#octo").classList.add("quake");
            if (!miss) right(a.L);
            if (!miss && NUM) mark(a.w[2], true, a.w[5]);
            await cry;
            await c.say("v_hit", 150);
            a.b.remove();
            $("#octo .panel").hidden = true;
            if (arms.every((q) => q.done)) {
              face("octo_joy");
              did("octo");
              pay(2);
              await befriend(c, "octo");
              return cheers(c, 2, ["v_won_any"]);
            }
            face("octo");
            tray.classList.remove("resting");
            busy = false;
            target(arms.findIndex((q) => !q.done));
          }),
      );
      await c.wait(400);
      busy = false;
      if (num("did:octo") < 2) {
        arms[0].b.classList.add("aim");
        if (NUM && arms[0].w[5] !== false) panel(arms[0]);
        (async () => {
          await c.tell("v_octo", 200, "v_arm", 200);
          target(aim);
        })();
      } else target(0);
      for (;;) {
        await c.wait(1000);
        if (!busy && Date.now() - poke > 8000) await word();
      }
    });
  },
  // night: a small light follows his finger; behind which of the signs is the ghost? The one whose letter he hears
  ghost() {
    scene("night", async (c) => {
      const box = $("#spots"),
        dark = $("#dark"),
        P =
          innerWidth > innerHeight
            ? [
                [14, 66],
                [33, 48],
                [52, 72],
                [69, 46],
                [87, 66],
              ]
            : [
                [20, 40],
                [74, 36],
                [46, 55],
                [20, 72],
                [78, 70],
              ],
        props = ["lantern", "pumpkin", "bush", "rune", "mush"];
      let got = 0,
        busy = true,
        L = null,
        poke = 0,
        waits = 0;
      const light = (x, y) => {
        dark.style.setProperty("--x", x + "px");
        dark.style.setProperty("--y", y + "px");
      };
      light(innerWidth / 2, innerHeight / 2);
      $("#night").onpointermove = $("#night").onpointerdown = (e) => {
        light(e.clientX, e.clientY);
        dark.classList.remove("auto");
      };
      const bar = () => ($("#caught").innerHTML = [0, 1, 2, 3].map((i) => star(i < got)).join(""));
      bar();
      $("#hear7").onclick = () => {
        if (!busy) {
          poke = Date.now();
          c.say("l_" + L);
        }
      };
      let wrong = false;
      function round() {
        wrong = false;
        waits = 0;
        L = wanted();
        const ls = shuffle([L, ...near_(L).slice(0, 4)]);
        box.innerHTML = ls
          .map(
            (x, i) =>
              `<button class="spot" data-l="${x}" style="left:${P[i][0]}%;top:${P[i][1]}%"><img src="${src(props[i])}"><b>${glyph(x, evo(x) && num("did:ghost") > 1 && Math.random() < 0.5)}</b></button>`,
          )
          .join("");
        box.querySelectorAll(".spot").forEach(
          (b) =>
            (b.onclick = async () => {
              if (busy) return;
              poke = Date.now();
              const x = b.dataset.l;
              if (x !== L) {
                slip(L, x);
                wrong = true;
                sfx.boing();
                b.classList.add("no");
                setTimeout(() => b.classList.remove("no"), 600);
                if (++waits > 1) hint();
                return c.say("l_" + x, 250, "v_again", "l_" + L);
              }
              busy = true;
              got++;
              bar();
              sfx.right();
              b.classList.add("found");
              b.insertAdjacentHTML("beforeend", `<img class="boo" src="${src("ghost_hit")}">`);
              confetti(20);
              if (!wrong) right(L);
              await c.say(200, "l_" + L, 200);
              if (got > 3) {
                dark.classList.add("day");
                did("ghost");
                pay(2);
                await befriend(c, "ghost");
                return cheers(c, 2, [pick(["v_super", "v_great"])]);
              }
              await c.wait(500);
              round();
              busy = false;
              poke = Date.now();
              c.say(200, "l_" + L, 350, "l_" + L);
            }),
        );
      }
      const hint = () => box.querySelector(`[data-l="${L}"]`)?.classList.add("glow");
      dark.classList.remove("day");
      dark.classList.add("auto");
      round();
      busy = false;
      poke = Date.now() + 6000;
      c.say(300, ...(num("did:ghost") < 2 ? ["v_ghost", 150, "v_light", 250] : []), "l_" + L, 350, "l_" + L);
      for (;;) {
        await c.wait(1000);
        if (!busy && Date.now() - poke > 8000) {
          poke = Date.now();
          if (++waits > 1 || pal() === "ghost") hint();
          await c.say("l_" + L);
        }
      }
    });
  },
  // how many beats has the word? one stroke of the drum for each
  drum() {
    scene("drum", async (c) => {
      const all = NUM ? known().filter((x) => x !== "0" && !big(x)) : Object.keys(BEATS).filter((w) => ANYPIC[w]),
        beatsOf = (x) => (NUM ? +x : BEATS[x]),
        max = num("did:drum") ? 3 : 2;
      let skip = false;
      let round = 0,
        w = null,
        hits = 0,
        timer = 0,
        busy = true,
        miss = 0,
        last = null;
      const st = $("#stones"),
        bar = () => ($("#beats").innerHTML = [0, 1, 2, 3].map((i) => star(i < round)).join(""));
      $("#drumb").innerHTML = `<img src="${src("drum")}">`;
      $("#dpic").innerHTML = "👏";
      st.innerHTML = "";
      bar();
      const stones = (k, ghost) =>
          (st.innerHTML = Array.from({ length: Math.max(k, ghost || 0) }, (_, i) => `<i class="${i < k ? "on" : ""}"></i>`).join("")),
        say = () => (NUM ? c.say(round % 2 ? "l_" + w : "v_howmany") : c.say("w_" + w, 450, "w_" + w));
      async function next_() {
        hits = 0;
        miss = 0;
        const b = 1 + ((round + ((Math.random() * 2) | 0)) % max);
        w = pick(all.filter((x) => (NUM || BEATS[x] === b) && x !== last));
        last = w;
        $("#dpic").innerHTML = NUM ? (round % 2 ? glyph(w, false) : pile(+w, randomThing(), { square: true })) : ANYPIC[w]; // things to count and the bare digit take turns
        stones(0);
        await say();
        busy = false;
      }
      // The rule was only spoken, so without sound nobody understood the drum (Thomy, 2026-12-31): show it first.
      async function demo() {
        const [word, parts] = NUM ? ["3", ["1", "2", "3"]] : [["banane", ["Ba", "na", "ne"]], ["tomate", ["To", "ma", "te"]], ["mama", ["Ma", "ma"]]].find(([x]) => PICS[x]) ?? [];
        if (!word) return;
        $("#dpic").innerHTML = NUM ? pile(3, "🍎", { square: true }) : PICS[word];
        st.innerHTML = parts.map(() => "<i></i>").join("");
        skip = false;
        const hand = document.createElement("div");
        hand.className = "drumhand";
        hand.textContent = "👆";
        $("#drum").append(hand);
        await c.say("v_drumshow", 250, ...(NUM ? [] : ["w_" + word, 350]));
        for (const [i, part] of parts.entries()) {
          if (skip) break;
          hand.animate([{ transform: "none" }, { transform: "translateY(-5vmin) scale(.85)", offset: 0.4 }, { transform: "none" }], { duration: 420 });
          await c.wait(150);
          st.children[i].className = "on";
          st.children[i].textContent = part;
          tone(110, 0, 0.25, "sine", 0.4, 55);
          $("#drumb").animate([{ transform: "scale(1.1,.86)" }, { transform: "none" }], { duration: 200 });
          if (NUM) await c.say("l_" + part, 100);
          else await c.wait(620);
        }
        for (const x of st.children) x.classList.add("yes");
        sfx.right();
        if (!skip) await c.say(200, (NUM ? "l_" : "w_") + word, 900);
        hand.remove();
      }
      document.querySelectorAll(".drumhand").forEach((e) => e.remove());
      $("#dpic").onclick = $("#hear8").onclick = () => {
        if (!busy && !hits) say();
      };
      $("#drumb").onpointerdown = () => {
        // the drum answers every touch, also when the stroke does not count yet
        $("#drumb").animate([{ transform: "scale(1.1,.86)" }, { transform: "none" }], { duration: 200 });
        if (busy) tone(150, 0, 0.12, "sine", 0.18, 90);
        if (!skip && $(".drumhand")) {
          skip = true;
          hush();
        }
        if (busy || hits > (NUM ? 11 : 4)) return;
        hits++;
        hush();
        tone(110, 0, 0.25, "sine", 0.4, 55);
        tone(200, 0, 0.06, "square", 0.08);
        stones(hits, miss > 1 ? beatsOf(w) : 0);
        $("#drumb").animate([{ transform: "scale(1.1,.86)" }, { transform: "none" }], { duration: 200 });
        if (NUM && hits <= 10) speak(["l_" + hits]);
        clearTimeout(timer);
        timer = setTimeout(check, NUM ? 1700 : 1250);
      };
      async function check() {
        if (!c.on()) return;
        busy = true;
        const k = beatsOf(w);
        if (!NUM && !miss) mark("silben", hits === k);
        if (hits === k) {
          round++;
          bar();
          sfx.right();
          for (const s of st.children) s.classList.add("yes");
          await c.say(150, (NUM ? "l_" : "w_") + w, 200);
          if (round > 3) {
            did("drum");
            pay(1);
            return cheers(c, 1, [pick(["v_super", "v_great"])]);
          }
          await c.wait(250);
          return next_();
        }
        miss++;
        sfx.boing();
        await c.say("v_oops", 150);
        hits = 0;
        stones(0, k);
        const parts = NUM ? null : cut(w),
          slow = parts && buf["y_" + w]; // the word in syllables, each 0.7 seconds long: the strokes fall with them
        if (!NUM) c.say(slow ? "y_" + w : "w_" + w);
        for (let i = 0; i < k; i++) {
          stones(i + 1, k);
          if (parts) [...st.children].forEach((x, n) => n <= i && (x.textContent = parts[n]));
          tone(110, 0, 0.2, "sine", 0.3, 55);
          if (NUM) await c.say("l_" + (i + 1));
          else await c.wait(slow ? 700 : Math.max(300, 900 / k));
        }
        await c.wait(700);
        stones(0, miss > 1 ? k : 0);
        if (NUM) await say();
        else await c.say("w_" + w);
        busy = false;
      }
      await c.wait(300);
      await c.say(...say1("drum", 300));
      if (num("did:drum") < 2) await demo();
      next_();
    });
  },
  // no letters at all, only listening: which of the three sounds like it at the end?
  rhyme() {
    scene("rhyme", async (c) => {
      let round = 0,
        busy = true,
        A,
        B_,
        seen = [];
      const row = $("#rcards"),
        bar = () => ($("#rstars").innerHTML = [0, 1, 2].map((i) => star(i < round)).join(""));
      bar();
      const ask = () => c.say("v_rhyme", "w_" + A);
      let tried = false;
      async function next_() {
        tried = false;
        if (seen.length >= RHYMES.length) seen = [];
        const p = shuffle(pick(RHYMES.filter((r) => !seen.includes(r)))).slice(0, 2);
        seen.push(RHYMES.find((r) => r.includes(p[0])));
        [A, B_] = p;
        const no = shuffle(
          Object.keys(BEATS).filter((x) => ANYPIC[x] && BEATS[x] === BEATS[B_] && rhymeOf(x) !== rhymeOf(A)),
        ).slice(0, 2);
        $("#rpic").innerHTML = ANYPIC[A];
        row.innerHTML = shuffle([B_, ...no])
          .map((x) => `<button class="pcard" data-w="${x}">${ANYPIC[x]}</button>`)
          .join("");
        row.querySelectorAll("button").forEach(
          (b) =>
            (b.onclick = async () => {
              if (busy) return;
              busy = true;
              if (!tried) mark("reime", b.dataset.w === B_);
              tried = true;
              const x = b.dataset.w;
              if (x === B_) {
                b.classList.add("yes");
                sfx.right();
                round++;
                bar();
                await c.say(200, "w_" + A, 150, "w_" + B_, 200, "v_rhymes", 300);
                if (round > 2) {
                  did("rhyme");
                  pay(2);
                  return cheers(c, 2, [pick(["v_super", "v_great"])]);
                }
                return next_();
              }
              b.classList.add("no");
              sfx.boing();
              setTimeout(() => {
                b.classList.remove("no");
                b.classList.add("dim");
                busy = false;
              }, 700);
              await c.tell("w_" + A, 150, "w_" + x, 200, "v_oops", 150, "w_" + A);
            }),
        );
        busy = false;
        await c.tell("v_rhyme", "w_" + A);
        for (const b of row.children) {
          b.classList.add("lift");
          setTimeout(() => b.classList.remove("lift"), 1000);
          await c.tell(150, "w_" + b.dataset.w);
        }
      }
      $("#hear9").onclick = $("#rpic").onclick = () => {
        if (!busy) ask();
      };
      await c.wait(300);
      next_();
    });
  },
  // pairs: first a Lautling and its big letter, later the big and the small one, later a picture and its first letter
  memory() {
    scene("memo", async (c) => {
      $("#hear12").onclick = () => c.say("v_memory");
      const k = num("did:memory"),
        mode = k < 2 ? 0 : k < 4 ? 1 : k % 3,
        N = k < 2 ? 4 : k < 5 ? 5 : 6,
        ls = [];
      for (const L of shuffle(wellKnown()).sort((a, b) => num("due:" + b) - num("due:" + a)))
        if (ls.length < N && !ls.some((x) => twins(x, L))) ls.push(L);
      const cards = shuffle(
        ls.flatMap((L) => {
          const w = pick(starts(L));
          return [
            [
              L,
              mode === 2 ? `<span class="em">${w[1]}</span>` : mode === 1 ? glyph(L, false) : NUM ? pile(+L, randomThing(), { square: true }) : mon(L, false, ""),
              mode === 2 && !NUM ? "w_" + w[0] : "l_" + L,
            ],
            [L, glyph(L, mode === 1), "l_" + L],
          ];
        }),
      );
      let open = [],
        busy = true,
        left = ls.length;
      const g = $("#grid");
      g.style.setProperty("--n", cards.length);
      g.innerHTML = cards
        .map(
          (x, i) =>
            `<button class="card" data-i="${i}"><span class="back"><img src="${src("egg")}"></span><span class="front">${x[1]}</span></button>`,
        )
        .join("");
      g.querySelectorAll(".card").forEach(
        (b) =>
          (b.onclick = async () => {
            if (busy || b.classList.contains("up")) return;
            b.classList.add("up");
            tone(500, 0, 0.06, "triangle", 0.1);
            open.push(b);
            const x = cards[b.dataset.i],
              p = c.say(x[2]);
            if (open.length < 2) return;
            busy = true;
            await p;
            const [a, d] = open;
            open = [];
            if (cards[a.dataset.i][0] === cards[d.dataset.i][0]) {
              sfx.right();
              a.classList.add("ok");
              d.classList.add("ok");
              if (!--left) {
                did("memory");
                pay(2);
                await c.wait(400);
                return cheers(c, 2, [pick(["v_super", "v_great"])]);
              }
            } else {
              await c.wait(650);
              a.classList.remove("up");
              d.classList.remove("up");
            }
            busy = false;
          }),
      );
      for (const b of g.children) b.classList.add("up");
      await c.say(...say1("memory", 300));
      await c.wait(k < 2 ? 1500 : 900);
      for (const b of g.children) b.classList.remove("up");
      busy = false;
    });
  },
  // on the dragon through the hoop with the right letter: three heights, all the time in the world, nothing to lose
  race() {
    scene("race", async (c) => {
      const d = $("#rdra"),
        box = $("#hoops"),
        Y = [26, 51, 76];
      let lane = 1,
        ok = 0,
        L = null;
      d.innerHTML = `<img src="${src("d_fly")}"><img class="sit" src="${src(look_("sit"))}">`;
      const move = () => (d.style.top = Y[lane] + "%"),
        bar = () => ($("#rgot").innerHTML = Array.from({ length: 7 }, (_, i) => star(i < ok)).join(""));
      move();
      bar();
      box.innerHTML = "";
      $("#race").onpointerdown = (e) => {
        if (e.target.closest("button")) return;
        const y = (e.clientY / innerHeight) * 100;
        lane = Y.map((v, i) => [Math.abs(v - y), i]).sort((a, b) => a[0] - b[0])[0][1];
        move();
        tone(330 + lane * -60, 0, 0.08, "sine", 0.08);
      };
      $("#hear10").onclick = () => c.say("l_" + L);
      await c.wait(300);
      await c.say(...say1("race", 200));
      for (let w = 0; w < 9 && ok < 7; w++) {
        L = wanted();
        const ls = shuffle([L, ...near_(L).slice(0, 2)]),
          T = w < 2 ? 6800 : 5900,
          hs = ls.map((x, i) => {
            const e = document.createElement("div");
            e.className = "rhoop";
            e.style.top = Y[i] + "%";
            e.innerHTML = `<img src="${src("hoop")}"><b>${glyph(x, false)}</b>`;
            box.append(e);
            e.animate([{ transform: "translate(0,-50%)" }, { transform: `translate(${-innerWidth * 1.5}px,-50%)` }], {
              duration: T,
              easing: "linear",
              fill: "forwards",
            }).onfinish = () => e.remove();
            return e;
          });
        c.say("l_" + L, 700, "l_" + L);
        await c.wait((T * (1.04 - 0.2)) / 1.5);
        const x = ls[lane];
        if (x === L) {
          ok++;
          bar();
          sfx.coin();
          strike(L, ...centre(d));
          hs[lane].classList.add("yes");
          save({ coins: num("coins") + 3 });
          right(L);
          await c.say("l_" + L);
        } else {
          slip(L, x);
          sfx.boing();
          d.classList.remove("quake");
          void d.offsetWidth;
          d.classList.add("quake");
          hs[ls.indexOf(L)].classList.add("yes");
          await c.say("l_" + x, 200, "l_" + L);
        }
        await c.wait(900);
      }
      did("race");
      pay(2);
      cheers(c, 2, [pick(["v_super", "v_great"])]);
    });
  },
});
// ---- the stone giant, at the very top: small letters on his armour, each breaks under the big one
function giant() {
  scene("giant", async (c) => {
    const ls = [];
    for (const L of shuffle(known().filter(n)).sort((a, b) => num("due:" + b) - num("due:" + a))) if (ls.length < 6) ls.push(L);
    const P = [
        [50, 47],
        [24, 42],
        [76, 42],
        [37, 66],
        [63, 66],
        [50, 80],
      ],
      body = $("#gbody"),
      tray = $("#gtray");
    let i = 0,
      busy = true,
      miss = 0,
      poke = Date.now(),
      waits = 0;
    const face = (k) => ($("#gface").src = src(k));
    face("giant");
    $("#plates").innerHTML = ls.map((L, j) => `<b class="plate" style="left:${P[j][0]}%;top:${P[j][1]}%">${NUM ? "" : glyph(L, true)}</b>`).join("");
    const plates = [...$("#plates").children];
    const sound = () => {
      poke = Date.now();
      return c.say(NUM && !waits && !miss ? "v_howmany" : "l_" + ls[i]);
    };
    $("#hear11").onclick = () => {
      if (!busy) sound();
    };
    body.onclick = () => {
      if (!busy) sound();
    };
    function turn() {
      miss = 0;
      waits = 0;
  $("#gbig").hidden = !NUM;
      $("#gbig").innerHTML = NUM ? dots(+ls[i]) : "";
          plates.forEach((p, j) => p.classList.toggle("aim", j === i));
      tray.innerHTML = shuffle([ls[i], ...near_(ls[i]).slice(0, 2)])
        .map((L) => `<button class="tile" data-l="${L}">${mon(L, false)}${cap_(L)}</button>`)
        .join("");
      tray.querySelectorAll(".tile").forEach((b) => (b.onclick = () => fire(b)));
      poke = Date.now();
      busy = false;
    }
    async function fire(b) {
      if (busy) return;
      busy = true;
      const L = ls[i],
        ok = b.dataset.l === L,
        [x, y] = centre(plates[i]),
        cry = (ok ? c.say : c.tell)("l_" + b.dataset.l);
      await throwTile(b, x, y, ok);
      if (!c.on()) return;
      if (!ok) {
        miss++;
        slip(L, b.dataset.l);
        if (miss > 1) tray.querySelector(`[data-l="${L}"]`).classList.add("hintt");
        busy = false;
        await cry;
        await c.tell(200, "l_" + L);
        return;
      }
      plates[i].classList.add("bang");
      face("giant_hit");
      $("#giant").classList.remove("quake");
      void $("#giant").offsetWidth;
      $("#giant").classList.add("quake");
      await cry;
      await c.say(pick(["v_hit", "v_hit2"]), 150);
      if (++i < ls.length) {
        face("giant");
        return turn();
      }
      face("giant_joy");
      $("#gbig").hidden = true;
    plates.forEach((p) => p.remove());
      tray.innerHTML = "";
      const first = !num("win:giant");
      save({ charge: 0 });
      await befriend(c, "giant");
      sfx.win();
      confetti(120);
      await c.say(200, "v_won_any", 300);
      if (first) return party("v_party2");
      testing ? goWorld() : restScene();
    }
    tray.innerHTML = "";
    sfx.grr();
    await c.wait(500);
    await c.say(num("win:giant") > 1 ? 300 : "v_giant", 200);
    turn();
    for (;;) {
      await c.wait(1000);
      if (!busy && Date.now() - poke > 6000) {
        if (++waits > 2) tray.querySelector(`[data-l="${ls[i]}"]`)?.classList.add("hintt");
        await sound();
      }
    }
  });
}
// ---- a natural end: after each gate the friends get sleepy, and the child decides
const today = [];
function restScene(on_ = () => goWorld()) {
  spent = 0;
  scene("rest", async (c) => {
    const friends = (today.length ? today : team()).filter((L) => !big(L) && INFO[L]).slice(-8);
    $("#rest .pals").innerHTML = `<div class="kid"><img src="${src(look_("w01"))}"><i>z</i></div>` + friends.map((L, i) => `<div style="animation-delay:${-i * 0.4}s">${mon(L, false, "")}<i>z</i></div>`).join("");
    $("#rest").classList.remove("asleep");
    let done = false;
    $("#rest .go").onclick = () => !done && on_();
    $("#rest .tree").onclick = () => !done && house(() => restScene(on_));
    $("#rest .sleep").onclick = async () => {
      if (done) return;
      done = true;
      $("#rest").classList.add("asleep");
      await c.say("v_night", 1200);
      today.length = 0;
      goStart();
    };
    await c.wait(400);
    await c.say("v_rest");
  });
}
// ---- the map: sixteen places, the way so far, and what comes next only as a shadow. Places already seen can be visited.
const MARKS = ["oak", "fir", "palm", "snowfir", "cactus", "castle", "crystal", "lolli", "jflower", "cloud", "rocket", "d_idle", "coral", "tower", "mushhouse", "giant"];
function map_() {
  inWorld = false;
  scene("places", async (c) => {
    const here = hero ? region(hero.y) : lvl(),
      box = $("#places .way");
    // friends that have not been seen for a while invite the child: at most three, never with a bonus or a deadline
    const homes = new Map(known().filter((L) => !big(L) && n(L) && (rusty(S, L, dayNo()) || num("due:" + L) > 1)).slice(0, 3).map((L) => [ORDER.findIndex((x) => x === L), L]).map(([i, L]) => [Array.from({ length: NR }, (_, k) => k).find((k) => knownCount(k) > i) ?? 0, L]));
    box.innerHTML = MARKS.map((m, k) => `<button data-k="${k}" class="${k > lvl() + 1 ? "far" : k > lvl() ? "next" : ""} ${k === here ? "here" : ""}" ${k > lvl() ? "disabled" : ""} aria-label="${PLACES[k]}"><img src="${src(m)}">${k === here ? `<img class="me" src="${src(look_("cheer"))}">` : ""}${homes.has(k) && k !== here ? `<img class="invites" src="${src(homes.get(k))}"><i>❤️</i>` : ""}</button>`).join("");
    box.querySelectorAll("button").forEach((b) => (b.onclick = () => {
      const k = +b.dataset.k;
      sfx.right();
      if (homes.has(k)) invited = homes.get(k);
      if (k !== here || !hero) {
        hero = birth(k);
        trail = [];
        cam = null;
        rob = null;
      }
      goWorld();
    }));
    box.querySelector(".here")?.scrollIntoView({ block: "center" });
    if (!num("did:map")) {
      did("map");
      await c.say("v_map");
    }
  });
}
$("#rest").style.backgroundImage = `url(${src("bg_night")})`;
$("#mapb").innerHTML = `<img src="${src("h_karte")}">`;
$("#mapb").onclick = () => inWorld && map_();
// ---- the tree house: coins buy furniture, he puts it where he likes
const GOODS = [
  ["teppich", 10, 50, 97, 36],
  ["lampe", 10, 10, 84, 16],
  ["blume", 15, 91, 82, 15],
  ["baer", 15, 31, 97, 15],
  ["sofa", 20, 74, 86, 30],
  ["bett", 25, 24, 85, 30],
  ["karte", 20, 15, 44, 18],
  ["rakete", 25, 86, 48, 13],
  ["fische", 30, 62, 80, 21],
  ["gitarre", 30, 40, 82, 12],
  ["rohr", 35, 92, 97, 18],
  ["pokal", 40, 49, 79, 11],
  // for the friends: found on the way, bought with what is left over
  ["!lantern", 45, 5, 62, 10],
  ["!drum", 50, 66, 97, 16],
  ["!chest", 55, 12, 97, 17],
  ["!lolli", 60, 58, 62, 11],
  ["!knight", 70, 96, 70, 13],
  ["!snowman", 75, 35, 68, 13],
  ["!ginger", 90, 80, 68, 20],
  ["!hoop", 100, 20, 66, 18],
];
const NAMES = { baer: "BÄR", fische: "FISCHE", rohr: "FERNROHR", "!lantern": "LATERNE", "!drum": "TROMMEL", "!chest": "TRUHE", "!lolli": "LOLLI", "!knight": "RITTER", "!snowman": "SCHNEEMANN", "!ginger": "KNUSPERHAUS", "!hoop": "RING" };
const goodPic = (k) => src(k[0] === "!" ? k.slice(1) : "h_" + k);
// every piece of furniture does something when it is touched
function act(k, e) {
  const img = e.firstElementChild,
    hop = [{ transform: "none" }, { transform: "translateY(-14%) rotate(-5deg)", offset: 0.4 }, { transform: "none" }];
  if (k === "gitarre") [262, 330, 392, 523, 392, 523].forEach((f, i) => tone(f, i * 0.17, 0.35, "triangle", 0.12));
  else if (k === "lampe") {
    $("#house").classList.toggle("dim");
    tone(700, 0, 0.05, "square", 0.05);
  } else if (k === "rakete") {
    sfx.power();
    return img.animate([{ transform: "none" }, { transform: "translateY(-70vh)", offset: 0.55 }, { transform: "translateY(-70vh)", offset: 0.65 }, { transform: "none" }], { duration: 2400, easing: "ease-in-out" });
  } else if (k === "pokal") {
    confetti(40);
    sfx.win();
  } else if (k === "rohr") {
    confetti(20);
    [880, 1175, 1568].forEach((f, i) => tone(f, i * 0.12, 0.3, "sine", 0.08));
  } else if (k === "fische") [500, 650, 820].forEach((f, i) => tone(f, i * 0.12, 0.12, "sine", 0.1, f * 1.6));
  else if (k === "!drum") [0, 0.18, 0.36, 0.5].forEach((t) => tone(110, t, 0.2, "sine", 0.35, 55));
  else if (k === "!lantern") $("#house").classList.toggle("dim");
  else if (buf["w_" + k]) speak(["w_" + k]);
  else sfx.boing();
  img.animate(hop, { duration: 420, easing: "ease-out" });
}
const TREE_ = () => `<img src="${src("treehouse")}">`;
function house(from_) {
  inWorld = false;
  const back = typeof from_ === "function" ? from_ : () => goWorld();
  scene("house", async (c) => {
    goBack = back;
    let giving = false;
    const gift = $("#gift");
    gift.innerHTML = `🍪<b><img src="${src("coin")}">3</b>`;
    gift.classList.remove("on");
    gift.onclick = () => {
      if (num("coins") < 3) return sfx.boing();
      giving = !giving;
      $("#house .lodgers")?.classList.toggle("wanted", giving);
      gift.classList.toggle("on", giving);
      sfx.right();
    };
    const room = $("#room"),
      shop = $("#shop");
    function draw() {
      $("#purse").innerHTML = `<img src="${src("coin")}">${num("coins")}`;
      room.innerHTML = `<img class="me" src="${src(look_("w01"))}">${pal() ? `<img class="mypal" src="${src(PALPIC[pal()])}">` : ""}`;
      // keepsakes from every place behind an opened gate, from both worlds; the crowned friends live here; the name plate lights up letter by letter
      const abc = readSave("lautlinge:" + held.id), zahlen = readSave("lautlinge:" + held.id + ":zahlen"), nowAbc = NUM ? abc : S, nowNum = NUM ? S : zahlen,
        shelf = (o) => MARKS.slice(0, o.lvl || 0).map((m) => `<img src="${src(m)}">`).join(""),
        crowned = [...LETTERS].filter((L) => nowAbc["n:" + L] >= 3), counted = numberOrder(10).filter((L) => nowNum["n:" + L] >= 3), fed = nowNum["ab:stage"] || 0;
      room.insertAdjacentHTML("beforeend", `<div class="plate_">${[...sounds(heldName())].map((L) => `<b class="${nowAbc["n:" + L] ? "on" : ""}">${label(L)}</b>`).join("")}</div><div class="shelf">${shelf(nowAbc)}</div><div class="shelf two">${shelf(nowNum)}</div>
        <div class="lodgers">${shuffle([...crowned.slice(-6), ...counted.slice(-5), ...numberOrder(10).slice(0, Math.min(10, fed))].filter((x, i, a) => a.indexOf(x) === i)).slice(0, 9).map((L, i) => `<button data-l="${L}" class="${num("gift:" + L) > 2 ? "bow" : ""}" style="animation-delay:${-i * 0.3}s"><img src="${src(L)}"></button>`).join("")}</div>`);
      room.querySelectorAll(".lodgers button").forEach((b) => (b.onclick = () => {
        if (giving && num("coins") >= 3) {
          save({ coins: num("coins") - 3, ["gift:" + b.dataset.l]: num("gift:" + b.dataset.l) + 1 });
          giving = false;
          $("#house .lodgers").classList.remove("wanted");
          gift.classList.remove("on");
          b.insertAdjacentHTML("beforeend", "<i>❤️</i>");
          sfx.win();
          c.say("v_gift", 100, "l_" + b.dataset.l);
          $("#purse").innerHTML = `<img src="${src("coin")}">${num("coins")}`;
          if (num("gift:" + b.dataset.l) > 2) b.classList.add("bow");
        } else c.say("l_" + b.dataset.l);
        b.animate([{ translate: "0 0" }, { translate: "0 -6vmin", offset: 0.4 }, { translate: "0 0" }], 450);
      }));
      for (const [k, p, x, y, w] of GOODS)
        if (bought(k)) {
          const e = document.createElement("button");
          e.className = "good";
          e.dataset.k = k;
          e.innerHTML = `<img src="${goodPic(k)}">`;
          const at = (X, Y) => {
            e.style.left = X + "%";
            e.style.top = Y + "%";
            e.style.zIndex = k === "teppich" ? 1 : k === "karte" ? 2 : Math.round(Y) + 3;
          };
          e.style.width = w + "vmin";
          at(num("hx:" + k) || x, num("hy:" + k) || y);
          let s = null,
            q = [0, 0];
          e.onpointerdown = (v) => {
            e.setPointerCapture(v.pointerId);
            s = [v.clientX, v.clientY];
            q = [parseFloat(e.style.left), parseFloat(e.style.top)];
            e.classList.add("held");
          };
          e.onpointermove = (v) => {
            if (s)
              at(
                Math.max(4, Math.min(96, q[0] + ((v.clientX - s[0]) / room.clientWidth) * 100)),
                Math.max(24, Math.min(99, q[1] + ((v.clientY - s[1]) / room.clientHeight) * 100)),
              );
          };
          e.onpointerup = e.onpointercancel = (v) => {
            if (!s) return;
            e.classList.remove("held");
            const d = Math.hypot(v.clientX - s[0], v.clientY - s[1]);
            s = null;
            save({ ["hx:" + k]: parseFloat(e.style.left), ["hy:" + k]: parseFloat(e.style.top) });
            if (d < 8) act(k, e);
          };
          room.append(e);
        }
      const left = GOODS.filter((g) => !bought(g[0]));
      shop.hidden = !left.length;
      shop.innerHTML = left
        .map(
          ([k, p]) =>
            `<button data-k="${k}" class="${num("coins") < p ? "dear" : ""}"><img src="${goodPic(k)}"><span>${NAMES[k] || k.toUpperCase()}</span><em><img src="${src("coin")}">${p}</em></button>`,
        )
        .join("");
      shop.querySelectorAll("button").forEach(
        (b) =>
          (b.onclick = () => {
            const g = GOODS.find((x) => x[0] === b.dataset.k);
            if (num("coins") < g[1]) {
              sfx.boing();
              return c.say("v_poor");
            }
            save({ coins: num("coins") - g[1], ["h:" + g[0]]: 1 });
            sfx.win();
            confetti(40);
            draw();
            c.say(200, "v_buy", ...(buf["w_" + g[0]] ? [150, "w_" + g[0]] : []));
          }),
      );
    }
    draw();
    await c.wait(200);
    if (!num("did:house")) {
      did("house");
      await c.say("v_house");
    }
  });
}

// ---- collection and parents
$("#houseb").innerHTML = `<img src="${src("treehouse")}">`;
$("#houseb").onclick = () => {
  if (inWorld) house();
};
function album() {
  $("#pals").innerHTML = PALS.map(
    (k) =>
      `<button data-k="${k}" class="${num("win:" + k) ? "" : "no"} ${pal() === k ? "on" : ""}"><img src="${src(PALPIC[k])}"><b>${num("win:" + k) ? PALHELP[k] : "?"}</b></button>`,
  ).join("");
  $("#pals")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          const k = b.dataset.k;
          if (!num("win:" + k)) return sfx.boing();
          save({ pal: pal() === k ? 0 : PALS.indexOf(k) + 1 });
          mates = [];
          sfx.right();
          album();
        }),
    );
}
$("#dexb").onclick = () => {
  inWorld = false;
  scene("dex", () => {
    album();
    const book = PLAYWORDS.filter((p) => num("read:" + p.w));
    $("#pals").insertAdjacentHTML("afterend", `<div id="book">${NUM ? "" : book.map((p) => `<button data-w="${p.w}">${PICS[p.w]}<b>${p.w[0].toUpperCase() + p.w.slice(1)}</b></button>`).join("")}</div>`);
    document.querySelectorAll("#book ~ #book").forEach((e) => e.remove());
    $("#book").querySelectorAll("button").forEach((b) => (b.onclick = () => speak(["w_" + b.dataset.w])));
    $("#dexgrid").innerHTML = [...ORDER]
      .map(
        (L) =>
          `<button class="dcard ${n(L) ? "" : "no"}" data-l="${L}">${mon(L)}<span class="stars">${[1, 2, 3].map((i) => star(i <= n(L))).join("")}</span></button>`,
      )
      .join("");
    $("#dexgrid").insertAdjacentHTML(
      "beforeend",
      SYL.filter((s) => num("egg:" + s))
        .map(
          (s) =>
            `<button class="dcard syl" data-s="${s}"><span class="baby">${mon(s[0], false)}${mon(s[1], false)}</span><b>${s.toUpperCase()}</b></button>`,
        )
        .join(""),
    );
    $("#dexgrid")
      .querySelectorAll("[data-s]")
      .forEach((b) => (b.onclick = () => speak(["s_" + b.dataset.s])));
    $("#dexgrid")
      .querySelectorAll("[data-l].dcard")
      .forEach(
        (b) =>
          (b.onclick = () => {
            if (n(b.dataset.l)) {
              sing(b.querySelector(".mon"));
              speak(["l_" + b.dataset.l]);
            } else sfx.boing();
          }),
      );
  });
};
let ht;
const gear = $("#gear");
gear.onpointerdown = () => {
  gear.classList.add("hold");
  ht = setTimeout(() => adults(parents), 1200);
};
gear.onpointerup =
  gear.onpointerleave =
  gear.onpointercancel =
    () => {
      gear.classList.remove("hold");
      clearTimeout(ht);
    };
function adults(then) {
  gear.classList.remove("hold");
  const a = 6 + ((Math.random() * 4) | 0),
    b = 6 + ((Math.random() * 4) | 0),
    box = $("#adult"),
    input = $("#adult input");
  $("#adult p").textContent = `Für Erwachsene: Wie viel ist ${a} × ${b}?`;
  input.value = "";
  box.classList.add("on");
  $("#adult .no").onclick = () => box.classList.remove("on");
  $("#adult form").onsubmit = (e) => {
    e.preventDefault();
    if (input.value.trim() !== String(a * b)) {
      $("#adult p").textContent = `Das stimmt nicht ganz. Wie viel ist ${a} × ${b}?`;
      input.value = "";
      return;
    }
    box.classList.remove("on");
    then();
  };
}
function parents() {
  gear.classList.remove("hold");
  inWorld = false;
  scene("par", () => {
    const mixed = (L) =>
      Object.keys(S)
        .filter((k) => k.startsWith(mixKey(L, "")) && num(k))
        .sort((a, b) => num(b) - num(a))
        .map((k) => k.slice(mixKey(L, "").length).toUpperCase() + " " + num(k) + "×")
        .join(", ") || "–";
    $("#parbox").innerHTML =
      `<h2>Für Eltern</h2><p>Laut antippen und mitsprechen. „Verwechselt mit“ zeigt, welche Kugel statt der richtigen flog.</p><table><tr><th>${NUM ? "Zahl" : "Laut"}</th><th></th><th>Gefangen</th><th>Verwechselt mit</th></tr>${[...ORDER].map((L) => `<tr><td>${NUM ? L : L.toUpperCase() + " " + L}</td><td><button class="b s" data-p="l_${L}">▶</button></td><td>${n(L)}</td><td>${mixed(L)}</td></tr>`).join("")}</table>${PLAYWORDS.filter((p) => !NUM && buf["x_" + p.w]).map(({ w }) => `<button class="b" data-p="x_${w}">▶ ${w[0].toUpperCase() + w.slice(1)}</button>`).join("")}<br><a class="b" id="cfg" href="/eltern">Kinder, Wörter, Fotos und Stimme einstellen</a><br><button class="b" id="uf">Gegen Grummel kämpfen</button>${[
        ["balloon", "Ballons"],
        ["chest", "Truhe"],
        ["egg", "Ei"],
        ["sign", "Schild"],
        ["drum", "Trommel"],
        ["octo", "Krake"],
        ["ghost", "Gespenst"],
        ["memory", "Paare"],
        ["rhyme", "Reime"],
        ["race", "Ringe"],
      ]
        .map(([k, t]) => `<button class="b" data-g="${k}">${t}</button>`)
        .join(
          "",
        )}<button class="b" data-g="raven">Rabe</button><button class="b" data-g="giant">Steinriese</button><button class="b" data-g="dragon">Drache</button><button class="b" data-g="party">Fest</button><button class="b" id="ua">Tor sofort aufwecken</button><button class="b" id="un">Nächstes Gebiet öffnen</button><button class="b" id="rs" style="background:#ffdcd6">Von vorne beginnen</button><button class="b" id="sv">Spielstand-Link kopieren</button><button class="b" id="fs">Vollbild</button>`;
    $("#fs").onclick = fullscreen;
    $("#sv").onclick = async (e) => {
      const u = location.origin + location.pathname + "#save=" + packSave();
      try {
        await navigator.clipboard.writeText(u);
        e.target.textContent = "Kopiert ✓";
      } catch {
        prompt("Link kopieren:", u);
      }
    };
    $("#parbox")
      .querySelectorAll("[data-p]")
      .forEach((b) => (b.onclick = () => speak([b.dataset.p])));
    $("#parbox")
      .querySelectorAll("[data-g]")
      .forEach(
        (b) =>
          (b.onclick = () =>
            b.dataset.g === "giant"
              ? giant()
              : b.dataset.g === "raven" || b.dataset.g === "dragon"
                ? duel(b.dataset.g)
                : b.dataset.g === "party"
                  ? party()
                  : PLAY[b.dataset.g]()),
      );
    const sure_ = (f) => askReset(null, "Das verändert den Spielstand dieses Kindes. Wirklich?", "Ja", f);
    $("#uf").onclick = () => sure_(() => {
      const o = {};
      known().forEach((L) => {
        if (!n(L)) o["n:" + L] = 1;
      });
      save(o);
      duel();
    });
    $("#ua").onclick = () => sure_(() => {
      const o = { charge: NEED };
      known().forEach((L) => {
        if (!n(L)) o["n:" + L] = 1;
      });
      save(o);
      goWorld();
    });
    $("#un").onclick = () => sure_(() => {
      {
        const o = { lvl: Math.min(NR - 1, lvl() + 1), charge: 0 };
        [...ORDER].slice(0, knownCount(o.lvl - 1)).forEach((L) => {
          if (!n(L)) o["n:" + L] = 1;
        });
        save(o);
        hero = null;
        parents();
      }
    });
    $("#rs").onclick = () => askReset(() => goWorld(["v_start"]));
  });
}
function askReset(done, text = "Wirklich von vorne beginnen? Alle Lautlinge und Kronen sind dann weg.", yes = "Ja, neu starten", instead) {
  const a = $("#ask");
  a.querySelector("p").textContent = text;
  a.querySelector(".yes").textContent = yes;
  a.classList.add("on");
  a.querySelector(".no").onclick = () => a.classList.remove("on");
  a.querySelector(".yes").onclick = () => {
    if (instead) {
      a.classList.remove("on");
      return instead();
    }
    const o = { lvl: 0, charge: 0, wins: 0, rest: 0, king: 0, dragon: 0, pal: 0 };
    for (const k in S) if (k.includes(":") && !SHARED.test(k)) o[k] = 0;
    last = null;
    hero = null;
    gone.clear();
    used.clear();
    rob = null;
    save(o);
    a.classList.remove("on");
    done();
  };
}
const played = () => [...ORDER].some(n) || lvl() > 0;
const everPlayed = () => ["", ":zahlen"].some((k) => Object.entries(readSave("lautlinge:" + held.id + k)).some(([x, v]) => /^(n:|lvl$|ab:)/.test(x) && v));
// everything that belongs to where the child stood in the other game
function leaveWorld() {
  hero = null;
  trail = [];
  rob = null;
  grum = null;
  last = null;
  lastGate = "";
  gone.clear();
  used.clear();
}
// back to the start screen, where letters, numbers and the counting frame stand side by side
function goStart() {
  inWorld = false;
  leaveWorld();
  // the puppy's button lies where the arrow back was: a double tap must not start it
  $("#title").style.pointerEvents = "none";
  setTimeout(() => ($("#title").style.pointerEvents = ""), 450);
  for (const b of MODES) {
    $(b).disabled = false;
    $(b).classList.remove("busy");
  }
  heroes();
  scene("title", () => {});
  pullSaves().then(() => $("#title.on") && choose(held.id)); // another device may have played on
}
$("#huntb").innerHTML = LENS;
$("#huntb").onclick = () => inWorld && PLAY.hunt();
$("#modeb").onclick = () => inWorld && !testing && goStart();
function fullscreen() {
  const e = document.documentElement;
  if (matchMedia("(pointer:coarse)").matches && !document.fullscreenElement)
    e.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {});
  navigator.wakeLock?.request("screen").catch(() => {});
}
// once a year and child, before the game begins
function birthday(b, then) {
  inWorld = false;
  scene("cake", (c) =>
    openCake({ ...c, age: b.age, name: heldName(), kid: src(look_("cheer")), guests: shuffle(NUM ? [..."1234567890"].slice(0, 8) : [..."masolinefbhruwk"].slice(0, 8)).map((L) => mon(L, false)).join(""), tone, sfx, confetti,
      done: () => {
        if (b.year) save({ ["gift:bd" + b.year]: 1, coins: num("coins") + 20 });
        then();
      },
    }),
  );
}
// two children at one tablet. Each brings what it knows from its own save; both get their coins there.
function duo() {
  inWorld = false;
  const out = () => (testing ? lab() : goStart());
  scene("duo", (c) => {
    goBack = out;
    const heard = PLAYWORDS.filter((p) => p.level < 3 && buf["w_" + p.w] && !["mama", "papa", "oma", "opa"].includes(p.w)).map((p) => p.w);
    openDuo({ ...c, src, star: (on) => star(on), pic: (w) => PICS[w], me: held.id, heard, sfx, confetti,
      all: HEROES.map((h) => {
        const abc = readSave("lautlinge:" + h.id), letters = [...LETTERS].filter((L) => abc["n:" + L] > 0);
        return { id: h.id, name: h.name, word: h.name.toLowerCase().split(/[^a-zäöüß]/)[0], picture: src(h.figure + "_cheer"), birthday: h.birthday, letters: letters.length,
          reads: readable(PLAYWORDS, letters, 2).filter((p) => heard.includes(p.w)).map((p) => p.w), counts: topAt(Number(readSave("lautlinge:" + h.id + ":zahlen").lvl) || 0, numbersOf(h).max) };
      }),
      reward: async (ids) => {
        if (testing) return;
        await pullSaves(); // only coins are added, on top of whatever was played elsewhere meanwhile
        setMode(NUM);
        for (const id of ids) {
          if (id === held.id) { save({ coins: num("coins") + 10 }); continue; }
          const key = "lautlinge:" + id, there = readSave(key);
          localStorage.setItem(key, JSON.stringify({ ...there, coins: (Number(there.coins) || 0) + 10 }));
          touch(key);
        }
      },
      done: out,
    });
  });
}
// the puppy: its visits are kept with the coins and the tree house, the same in letters and numbers
function pup() {
  inWorld = false;
  const out = () => (testing ? lab() : goStart());
  scene("pup", (c) => {
    goBack = out;
    openPup({ ...c, src, sfx, tone, confetti, visits: num("gift:pup"), came: () => save({ "gift:pup": num("gift:pup") + 1 }), done: out });
  });
}
const MODES = ["#play", "#play123", "#playab", "#playduo", "#playpup"];
async function startGame(button, num, go) {
  spent = 0;
  fullscreen();
  setMode(num);
  hud();
  for (const b of MODES) $(b).disabled = true;
  $(button).classList.add("busy");
  // the start screen may have stood open for hours while the child played on elsewhere: the newest save first (2027-01-01)
  await Promise.all([ac ? null : initAudio(), loadSprites(), pullSaves()]);
  setMode(num);
  hud();
  const b = birthdayNow(held.birthday, new Date());
  b && !S["gift:bd" + b.year] ? birthday(b, go) : go();
}
const toWorld_ = () => goWorld([n(ORDER[0]) ? "v_grass" : "v_start"]);
$("#play").onclick = () => startGame("#play", false, toWorld_);
$("#play123").onclick = () => startGame("#play123", true, toWorld_);
$("#playduo").innerHTML = HEROES.slice(0, 2).map((h) => `<img src="${src(h.figure + "_cheer")}" alt="">`).join("");
$("#playpup").innerHTML = `<img src="${src("pup_idle")}" alt="">`;
$("#playduo").onclick = () => startGame("#playduo", NUM, duo);
$("#playpup").onclick = () => startGame("#playpup", NUM, pup);
$("#playab").onclick = () => startGame("#playab", true, abacus);
$("#abacus").style.backgroundImage = `url(${src("bg_room")})`;
$("#abacus .tree").innerHTML = $("#rest .tree").innerHTML = TREE_();
$("#abacus .tree").onclick = () => {
  goBack = () => {};
  house(() => (testing ? lab() : abacus()));
};
$("#abacus .big").innerHTML = $("#twist .big").innerHTML = $("#slide .big").innerHTML = $("#look .big").innerHTML = $("#letter .big").innerHTML = $("#ear .big").innerHTML = $("#line_ .big").innerHTML = $("#hunt .big").innerHTML = $("#duo .big").innerHTML = $("#pup .big").innerHTML = EAR;
// the counting frame keeps its stage in the numbers' save; its coins go into the same purse as all others
let rounds = 0;
// sums on the frame that are still open, kept in the child's own save as plain numbers: 1000000 × op + 1000 × a + b
function pending(stage, list) {
  const key = (i) => "offen:" + stage + "_" + i;
  if (list) save(Object.fromEntries([0, 1].map((i) => [key(i), list[i] ? (list[i].op === "−" ? 2 : 1) * 1e6 + list[i].a * 1000 + list[i].b : 0])));
  return [0, 1].flatMap((i) => {
    const v = num(key(i)), a = Math.floor((v % 1e6) / 1000), b = v % 1000;
    return v && b ? [{ kind: stage === 6 ? "fill" : "sum", a, op: v >= 2e6 ? "−" : "+", b, result: v >= 2e6 ? a - b : a + b }] : [];
  });
}
function abacus(fromWorld = false) {
  scene("abacus", (c) =>
    openAbacus({
      ...c,
      set: numSet(),
      done: num("ab:stage"),
      src,
      star: (on) => star(on),
      sfx,
      click: () => tone(620, 0, 0.05, "triangle", 0.12),
      confetti,
      mark,
      skip: hush,
      pending,
      finished: (id) => {
        save({ "ab:stage": Math.max(num("ab:stage"), id), coins: num("coins") + 5 });
        pay(1);
        did("frame");
        rounds++;
      },
      coins: () => num("coins"),
      served: (n) => String(n).split("").forEach((d) => !today.includes(d) && today.push(d)),
      // the question whether to go on comes after the first new stage or every third round, not every time
      rest: (fresh_) => (fromWorld ? goWorld() : testing || !(fresh_ || rounds % 3 === 0) ? abacus() : restScene(() => abacus())),
      back: (f) => (goBack = f),
      leave: () => (fromWorld ? goWorld() : testing ? lab() : goStart()),
    }),
  );
}
addEventListener("contextmenu", (e) => e.preventDefault());
// Every answer gives way under the finger at once. By a class, not by :active: Safari on the iPhone shows that only now and then.
const PRESS = ".tile,.pcard,.card,.spot,.arm,.ball,.round,.answers button,.cards button,.tray button,.field button,.pictures button,.row button,.choice button,.stages button,.lodgers button";
addEventListener("pointerdown", (e) => e.target.closest?.(PRESS)?.classList.add("pressed"), true);
for (const t of ["pointerup", "pointercancel"]) addEventListener(t, () => setTimeout(() => document.querySelectorAll(".pressed").forEach((x) => x.classList.remove("pressed")), 90), true);
document.addEventListener("visibilitychange", () => {
  if (ac) document.hidden ? ac.suspend() : ac.resume();
});
{
  const m = location.hash.match(/save=([\w-]+)/),
    o = m && unpackSave(m[1]);
  if (m) history.replaceState(null, "", location.pathname);
  if (o) {
    setMode(!!o.zahlen);
    if (played())
      askReset(
        () => {
          save(o);
        },
        "Mitgebrachten Spielstand laden? Der Spielstand auf diesem Gerät wird ersetzt.",
        "Ja, laden",
      );
    else save(o);
  }
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && document.fullscreenElement) navigator.wakeLock?.request("screen").catch(() => {});
});
setMode(NUM);
hud();
requestAnimationFrame(tick);
pullSaves().then(() => $("#title.on") && !ac && choose(held.id));

// ---- playtesting: opened from the parents' page (/#labor). It has a save of its own.
const GAMES = [
  ["grass", "Gras"],
  ["gate", "Tor"],
  ["abacus", "Rechenrahmen"],
  ["twist", "Drehzahlen"],
  ["slide", "Silbenrutsche"],
  ["look", "Schau genau"],
  ["letter", "Post"],
  ["ear", "Ohren auf"],
  ["line", "Zahlenstrahl"],
  ["map", "Karte"],
  ["rest", "Pause"],
  ["raven", "Rabe"],
  ["octo", "Krake"],
  ["ghost", "Gespenst"],
  ["giant", "Steinriese"],
  ["drum", "Silben-Trommel"],
  ["rhyme", "Reime"],
  ["memory", "Paare"],
  ["race", "Ringe fliegen"],
  ["house", "Baumhaus"],
  ["grummel", "Grummel"],
  ["king", "König"],
  ["dragon", "Drache"],
  ["balloon", "Ballons"],
  ["chest", "Truhe"],
  ["egg", "Ei"],
  ["sign", "Schild"],
  ["party", "Fest"],
  ["hunt", "Schatzsuche"],
  ["cake", "Geburtstag"],
  ["duo", "Zu zweit"],
  ["pup", "Flocki"],
];
if (location.hash === "#labor") {
  history.replaceState(null, "", location.pathname);
  setTimeout(lab);
}
function testSave(k, full) {
  const o = { lvl: k, charge: full ? NEED : 0, coins: 250, wins: 3, rest: 9, king: k > 5 ? 1 : 0, dragon: k > 11 ? 1 : 0 };
  [...ORDER].slice(0, k ? knownCount(k - 1) : 0).forEach((L) => (o["n:" + L] = 3));
  if (k > 11) o["did:land3"] = 1;
  for (const g of ["balloon", "chest", "egg", "sign"]) if (k >= NEEDS[g]) o["did:" + g] = 2;
  return o;
}
function begin(o) {
  if (!testing) {
    testing = true;
    $("#test").hidden = false;
  }
  STORE = "lautlinge-test";
  S = {};
  save(o);
  hero = null;
  trail = [];
  rob = null;
  grum = null;
  last = null;
  gone.clear();
  used.clear();
}
async function wakeUp() {
  if (!SPR.grass5 || !ac) await Promise.all([initAudio(), loadSprites()]);
}
function lab() {
  inWorld = false;
  scene("lab", () => {
    let full = false,
      news = false;
    const box = $("#labbox");
    box.innerHTML = `<h2>Testen</h2><p>Eigener Spielstand: der Fortschritt der Kinder bleibt, wie er ist. Zurück zum echten Spiel mit „Test beenden“.</p><h3>Gebiet</h3><div>${PLACES.map((p, k) => `<button class="b" data-r="${k}">${k + 1} ${p}</button>`).join("")}</div><label><input type="checkbox" id="labnum" ${NUM ? "checked" : ""}> Zahlen statt Buchstaben</label><label><input type="checkbox" id="labfull"> Tor sofort wach (5 Edelsteine)</label><label><input type="checkbox" id="laball"> Alle neuen Spiele schon freigeschaltet</label><h3>Direkt spielen</h3><div>${GAMES.map(([k, t]) => `<button class="b" data-g="${k}">${t}</button>`).join("")}</div><button class="b" id="labend" style="background:#ffdcd6">Test beenden</button>`;
    const opened = () => ($("#laball").checked ? Object.fromEntries([...newer().map((k) => ["did:" + k, 2]), ["did:raven", 1]]) : {});
    box.querySelectorAll("[data-r]").forEach(
      (b) =>
        (b.onclick = async () => {
          b.textContent = "…";
          await wakeUp();
          setMode($("#labnum").checked); // before the save is made up: it holds letters or numbers
          begin({ ...testSave(+b.dataset.r, $("#labfull").checked), ...opened() });
          goWorld();
        }),
    );
    box.querySelectorAll("[data-g]").forEach(
      (b) =>
        (b.onclick = async () => {
          const g = b.dataset.g;
          b.textContent = "…";
          await wakeUp();
          if (!testing || !num("lvl") || $("#labnum").checked !== NUM) {
            setMode($("#labnum").checked);
            begin({ ...testSave(14), ...opened() });
          }
          if (!hero) hero = birth(lvl());
          mood();
          if (g === "raven") rob = { x: hero.x, y: hero.y, L: pick(team()), st: "flee", rest: 9 };
          if (g === "grass") return encounter(next());
          if (g === "gate") return spell();
          if (g === "abacus") return abacus();
          if (g === "map") return map_();
          if (g === "rest") return restScene();
          g === "giant"
            ? giant()
            : g === "house"
              ? house()
              : g === "party"
                ? party()
                : g === "grummel"
                  ? duel()
                  : ["raven", "king", "dragon"].includes(g)
                    ? duel(g)
                    : PLAY[g]();
        }),
    );
    $("#labend").onclick = () => location.reload();
  });
}
$("#test").onclick = lab;
