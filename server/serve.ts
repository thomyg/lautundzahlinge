// Serves the game and keeps what the parents set: children, words, photos, recordings. Reached only through the tailnet.
import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { promisify } from 'node:util';
import { validDate } from '../src/cake.ts';
import { DEFAULTS, validWord, withGuest, type Config, type Hero, type WordSetting } from '../src/words.ts';

const run = promisify(execFile);
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webmanifest': 'application/manifest+json', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const SOUND_KEY = /^[lvwxsy]_[a-zäöüßαεισχ0-9_]{1,24}$/;
class Refused extends Error { status: number; constructor(status: number, message: string) { super(message); this.status = status; } }

export function start(o: { web: string; data: string; port: number; door?: { port: number; from: string } }) {
  for (const d of ['photo', 'sound', 'saves']) mkdirSync(join(o.data, d), { recursive: true });
  const file = join(o.data, 'config.json');
  let config: Config = existsSync(file) ? { ...DEFAULTS, ...JSON.parse(readFileSync(file, 'utf8')) } : structuredClone(DEFAULTS);
  config.heroes = withGuest(config.heroes);
  // ---- the children's progress: one small file per child, letters and numbers apart
  type Save = { t: number; s: Record<string, number> };
  const saveFile = (id: string, mode: string) => join(o.data, 'saves', `${id}.${mode}.json`), readSave = (id: string, mode: string): Save | null => { try { return JSON.parse(readFileSync(saveFile(id, mode), 'utf8')); } catch { return null; } };
  const store = () => { writeFileSync(file + '.new', JSON.stringify(config, null, 2)); renameSync(file + '.new', file); };

  async function body(req: IncomingMessage, max: number) {
    const parts: Buffer[] = []; let size = 0;
    for await (const p of req) { size += p.length; if (size > max) throw new Refused(413, 'Die Datei ist zu groß.'); parts.push(p); }
    return Buffer.concat(parts);
  }
  /** Takes only what the game knows; anything else is refused rather than stored. */
  function check(x: any): Pick<Config, 'heroes' | 'words' | 'difficulty'> {
    const bad = (m: string) => { throw new Refused(400, m); };
    if (!Array.isArray(x?.heroes) || !x.heroes.length || x.heroes.length > 7 || !Array.isArray(x.words) || x.words.length > 500) bad('Unvollständige Einstellungen.');
    if (!['auto', 1, 2, 3].includes(x.difficulty)) bad('Unbekannte Schwierigkeit.');
    const heroes = x.heroes.map((h: any): Hero => {
      const name = String(h.name ?? '').normalize('NFC').trim();
      if (!/^\w{1,20}$/.test(h.id) || !name || name.length > 20 || !['boy', 'girl', 'teal', 'violet', 'dad'].includes(h.figure)) bad('Ein Kind braucht einen Namen und eine Figur.');
      const numbers = h.numbers ? { max: ([5, 10, 20] as const).find(m => m === h.numbers.max) ?? 100 as const, minus: h.numbers.minus !== false, abacus: h.numbers.abacus === 10 ? 10 as const : h.numbers.abacus === 20 ? 20 as const : 100 as const } : undefined;
      return { id: h.id, name, figure: h.figure, ...(numbers ? { numbers } : {}), ...(['auto', 1, 2, 3].includes(h.difficulty) ? { difficulty: h.difficulty } : {}), ...(validDate(h.birthday) ? { birthday: h.birthday } : {}) };
    });
    const words = x.words.map((s: any): WordSetting => {
      if (!validWord(String(s.w))) bad(`„${s.w}“ geht nicht: 2 bis 14 Buchstaben, ohne Leerzeichen.`);
      if (s.photo && !/^[a-f0-9]{16}\.jpg$/.test(s.photo)) bad('Unbekanntes Foto.');
      return { w: s.w, ...([1, 2, 3, 4, 5].includes(s.beats) ? { beats: s.beats } : {}), ...([1, 2, 3].includes(s.level) ? { level: s.level } : {}), ...(s.photo ? { photo: s.photo } : {}), ...(s.off ? { off: true } : {}), ...(s.own ? { own: true } : {}) };
    });
    if (new Set(words.map((w: WordSetting) => w.w)).size !== words.length || new Set(heroes.map((h: Hero) => h.id)).size !== heroes.length) bad('Etwas ist doppelt.');
    return { heroes: withGuest(heroes), words, difficulty: x.difficulty };
  }
  const json = (res: ServerResponse, x: unknown, status = 200) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(x)); };
  function send(res: ServerResponse, root: string, path: string, cache: string) {
    const f = normalize(join(root, path));
    if (!f.startsWith(normalize(root) + sep) || !existsSync(f) || !statSync(f).isFile()) throw new Refused(404, 'Nicht gefunden.');
    res.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream', 'content-length': statSync(f).size, 'cache-control': cache, 'x-content-type-options': 'nosniff' });
    createReadStream(f).pipe(res);
  }

  async function handle(req: IncomingMessage, res: ServerResponse) {
    const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname).normalize('NFC'), write = req.method !== 'GET' && req.method !== 'HEAD';
    // Another website open in the same browser must not change anything here.
    if (write && new URL(req.headers.origin ?? 'http://none').host !== (req.headers['x-forwarded-host'] ?? req.headers.host)) throw new Refused(403, 'Nur von der eigenen Seite.');
    if (path === '/api/config') {
      if (write) { config = { ...config, ...check(JSON.parse((await body(req, 300_000)).toString())) }; store(); }
      return json(res, config);
    }
    if (path === '/api/saves') return json(res, Object.fromEntries(config.heroes.flatMap(h => ['abc', 'zahlen'].map(m => [`${h.id}/${m}`, readSave(h.id, m)] as const)).filter(([, s]) => s)));
    if (path === '/api/before') return json(res, config.heroes.filter(h => ['abc', 'zahlen'].some(m => readSave(h.id, m + '.before'))).map(h => h.id));
    const back = path.match(/^\/api\/before\/(\w{1,20})$/)?.[1];
    if (back && req.method === 'POST') {
      for (const m of ['abc', 'zahlen']) { const old = readSave(back, m + '.before'); if (old) { writeFileSync(saveFile(back, m), JSON.stringify({ t: Date.now(), s: old.s })); rmSync(saveFile(back, m + '.before')); } }
      return json(res, { ok: true });
    }
    const slot = path.match(/^\/api\/save\/(\w{1,20})\/(abc|zahlen)$/);
    if (slot && req.method === 'PUT') {
      const [, id, mode] = slot as unknown as [string, string, string], x = JSON.parse((await body(req, 200_000)).toString());
      if (!config.heroes.some(h => h.id === id) || !Number.isFinite(x?.t) || typeof x.s !== 'object' || !x.s || Object.entries(x.s).some(([k, v]) => !/^[\p{L}\w:]{1,40}$/u.test(k) || !Number.isFinite(v))) throw new Refused(400, 'Unlesbarer Spielstand.');
      const old = readSave(id, mode); if (old && old.t > x.t) return json(res, old, 409);
      // starting over keeps a copy, so that a parent can bring the old state back
      if (old && Object.keys(old.s).length && (!Object.keys(x.s).length || new URL(req.url!, 'http://x').searchParams.has('keep'))) writeFileSync(saveFile(id, mode + '.before'), JSON.stringify(old));
      writeFileSync(saveFile(id, mode) + '.new', JSON.stringify({ t: x.t, s: x.s })); renameSync(saveFile(id, mode) + '.new', saveFile(id, mode)); return json(res, { ok: true });
    }
    if (path === '/api/photo' && req.method === 'POST') {
      const data = await body(req, 3_000_000);
      if (data[0] !== 0xff || data[1] !== 0xd8) throw new Refused(400, 'Das ist kein Foto, das ich lesen kann.');
      const name = randomBytes(8).toString('hex') + '.jpg'; writeFileSync(join(o.data, 'photo', name), data);
      return json(res, { photo: name });
    }
    const sound = path.match(/^\/api\/sound\/(.+)$/)?.[1];
    if (sound && write) {
      if (!SOUND_KEY.test(sound)) throw new Refused(400, 'Unbekannter Ton.');
      const target = join(o.data, 'sound', sound + '.mp3');
      if (req.method === 'DELETE') { rmSync(target, { force: true }); delete config.sounds[sound]; store(); return json(res, config.sounds); }
      const raw = join(o.data, randomBytes(6).toString('hex') + '.raw'), out = raw + '.mp3';
      try {
        writeFileSync(raw, await body(req, 8_000_000));
        const unreadable = () => { throw new Refused(400, 'Die Aufnahme war nicht lesbar.'); };
        // First as loud as the others, then silence off both ends: a soft "h" or a very short "t" must survive the cut.
        const { stderr } = await run('ffmpeg', ['-i', raw, '-af', 'highpass=f=70,volumedetect', '-f', 'null', '-'], { timeout: 30_000 }).catch(unreadable);
        const peak = Number(stderr.match(/max_volume: (-?[\d.]+) dB/)?.[1] ?? -99);
        if (peak < -45) throw new Refused(400, 'Da war nichts zu hören. Bitte noch einmal.');
        const trim = 'silenceremove=start_periods=1:start_threshold=-36dB:start_silence=0.05';
        await run('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-af', `highpass=f=70,volume=${-2 - peak}dB,${trim},areverse,${trim},areverse,apad=pad_dur=0.08`, '-ar', '24000', '-ac', '1', '-b:a', '96k', out], { timeout: 30_000 }).catch(unreadable);
        renameSync(out, target);
      } finally { rmSync(raw, { force: true }); rmSync(out, { force: true }); }
      config.sounds = { ...config.sounds, [sound]: Date.now() }; store();
      return json(res, config.sounds);
    }
    if (write) throw new Refused(405, 'Das geht hier nicht.');
    if (path.startsWith('/data/photo/')) return send(res, join(o.data, 'photo'), path.slice(12), 'max-age=31536000, immutable');
    if (path.startsWith('/data/sound/')) return send(res, join(o.data, 'sound'), path.slice(12), 'max-age=31536000, immutable');
    if (path === '/') return send(res, o.web, 'index.html', 'no-cache');
    if (path === '/eltern') return send(res, o.web, 'eltern.html', 'no-cache');
    return send(res, o.web, path.slice(1), path.startsWith('/a/') ? 'max-age=31536000, immutable' : 'no-cache');
  }
  const answer = (req: IncomingMessage, res: ServerResponse) => handle(req, res).catch(e => {
    const status = e instanceof Refused ? e.status : e instanceof SyntaxError || e instanceof URIError || e instanceof TypeError ? 400 : 500;
    if (status === 500) console.error(new Date().toISOString(), req.method, req.url, e);
    if (!res.headersSent) json(res, { error: e instanceof Refused ? e.message : 'Das hat nicht geklappt.' }, status); else res.destroy();
  });
  const server = createServer(answer);
  // The door to the home network (2026-12-31), for the children's Fire tablets: only the Raspberry Pi may knock, it passes the
  // game on to pi.lan. Through it one can play and keep the progress, nothing else: the parents' page stays in the tailnet.
  const door = o.door && createServer((req, res) => {
    const path = decodeURIComponent((req.url ?? '/').split('?')[0]!), from = req.socket.remoteAddress?.replace('::ffff:', '');
    const play = req.method === 'GET' || req.method === 'HEAD' ? /^\/($|a\/|data\/|api\/(config|saves)$|manifest\.webmanifest$|icon-\d+\.png$|sw\.js$)/.test(path) : req.method === 'PUT' && path.startsWith('/api/save/');
    if (from !== o.door!.from) return void res.destroy();
    if (!play) { res.writeHead(403, { 'content-type': 'text/html; charset=utf-8' }); return void res.end('<meta name="viewport" content="width=device-width"><p style="font:20px sans-serif;padding:2em">Einstellen geht nur über Tailscale. <a href="/">Zum Spiel</a></p>'); }
    void answer(req, res);
  }).listen(o.door.port, '0.0.0.0');
  if (door) server.on('close', () => { door.close(); door.closeAllConnections(); });
  return new Promise<typeof server>(ok => server.listen(o.port, '127.0.0.1', () => ok(server)));
}
if (import.meta.main) {
  const root = join(import.meta.dirname, '..');
  await start({ web: process.env.LAUTLINGE_WEB ?? join(root, 'dist'), data: process.env.LAUTLINGE_DATA ?? join(root, '.data'), port: Number(process.env.LAUTLINGE_PORT ?? 4495), ...(process.env.LAUTLINGE_DOOR ? { door: { port: 4496, from: process.env.LAUTLINGE_DOOR } } : {}) });
}
