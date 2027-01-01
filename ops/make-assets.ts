// Draws the letter monsters the original lacks and speaks the new words. Existing files are kept: delete one to redo it.
// Needs az login and the AZURE_ names in ops/.env.local. `node ops/make-assets.ts [img|sound|cut]`
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cut, SYLLABLES } from '../src/words.ts';
import { ABACUS_LINES, BIG_NUMBERS, LINES, NUMBER_LINES, NUMBER_WORDS } from '../src/lines.ts';

const root = join(import.meta.dirname, '..'); process.loadEnvFile(join(import.meta.dirname, '.env.local'));
const { AZURE_SUBSCRIPTION: SUB = '', AZURE_GROUP: RG = '', AZURE_IMAGES: RES = '', AZURE_SPEECH: SPEECH = '' } = process.env;
const az = (...a: string[]) => execFileSync('az', [...a, '--subscription', SUB, '-o', 'tsv'], { encoding: 'utf8' }).trim();
const what = process.argv[2];

const MONSTERS: Record<string, string> = {
  t: 'a friendly orange tiger whose body forms the capital letter T: arms stretched wide as the crossbar, body as the stem',
  d: 'a cheerful green baby dinosaur whose body forms the capital letter D: straight back on the left, big round belly on the right, a hole in the middle',
  g: 'a cute white goose curled so that body and neck form the capital letter G',
  z: 'a happy zebra bent so that its body forms the capital letter Z with two sharp corners',
  ä: 'a cute brown monkey forming the capital letter Ä: two legs as the A, arms as the crossbar, and two round red apples floating above the head as the two dots',
  ö: 'a round yellow lion cub whose mane forms the capital letter Ö: a ring with a hole, and two little round ears floating clearly above as the two dots',
  ü: 'a cute turquoise axolotl bent into the capital letter Ü: U shape open at the top, and two round bubbles floating above as the two dots',
  j: 'a spotted yellow jaguar whose hanging body and curled tail form the capital letter J, hook to the left',
  v: 'a small blue bird with both wings raised high so that its body forms the capital letter V',
  c: 'a green chameleon curled so that its body forms the capital letter C, open to the right',
  ß: 'a pink seahorse whose body forms the German letter ß (sharp s): a straight stem on the left, two bumps on the right, open at the bottom',
  x: 'a red crab-like fox puppy with crossed arms and legs so that its body forms the capital letter X',
  y: 'a shaggy brown yak standing on one leg with both horns-arms raised so that its body forms the capital letter Y',
  q: 'a violet jellyfish whose ring-shaped body forms the capital letter Q with one short tentacle as the tail at the lower right',
};
// the number game's friends: ten digits, every larger number stands as several of them side by side
const DIGITS: Record<string, string> = {
  0: 'a round smiling light blue penguin curled into a ring that forms the digit 0, with an open hole in the middle',
  1: 'a slim yellow giraffe whose straight neck and body form the digit 1, the head bent to the left as the small upper stroke',
  2: 'a white swan with an orange beak whose curved neck, back and flat base form the digit 2',
  3: 'a fluffy orange squirrel whose two round curves form the digit 3, open to the left',
  4: 'a green frog sitting with one leg angled so that its body forms the digit 4',
  5: 'a purple hippo whose flat head, short neck and big round belly form the digit 5',
  6: 'a green snail whose raised neck and round shell form the digit 6',
  7: 'a pink flamingo whose horizontal head and beak and slanted straight body form the digit 7',
  8: 'a black and yellow bee whose round head-part and round belly form the digit 8, with two open holes, small wings at the waist',
  9: 'a red ladybird-like turtle whose big round head-ring on top and curved tail below form the digit 9',
};
// the puppy of the smallest (2027-01-01): the first picture is the model for all others, so that it stays the same dog
const PUP: Record<string, string> = {
  pup_idle: 'sitting upright and looking at the viewer, mouth closed in a small smile',
  pup_eat: 'sitting upright, mouth wide open, waiting to be fed',
  pup_happy: 'jumping for joy, all paws off the ground, eyes closed in a big smile',
  pup_sleep: 'curled up asleep on a round light blue cushion, eyes closed',
};
const PUP_LOOK = 'a small fluffy baby puppy, cream white fur with caramel brown floppy ears and one caramel brown patch around the left eye, blue collar with a round golden tag without any writing';
async function puppy() {
  const endpoint = az('cognitiveservices', 'account', 'show', '-n', RES, '-g', RG, '--query', 'properties.endpoint').replace(/\/$/, ''), key = az('cognitiveservices', 'account', 'keys', 'list', '-n', RES, '-g', RG, '--query', 'key1');
  const draw = async (name: string, pose: string, refs: string[]) => {
    const out = join(root, `assets/raw/${name}.png`); if (existsSync(out)) return;
    for (let n = 0; n < 12; n++) {
      const f = new FormData(); f.set('model', 'gpt-image-2'); f.set('size', '1024x1024'); f.set('quality', 'medium'); f.set('output_format', 'png'); refs.forEach(r => f.append('image[]', new Blob([readFileSync(join(root, `assets/raw/${r}.png`))], { type: 'image/png' }), r + '.png'));
      f.set('prompt', `${refs[0] === 'pup_idle' ? 'The reference picture shows a puppy. Draw exactly this same puppy again, same colours, same collar, same drawing style' : "The reference pictures show the drawing style of a children's game: thick dark outline, soft shading, big friendly eyes. In this style draw " + PUP_LOOK}: ${pose}. The whole figure is visible with space around it. No letters, no text, no shadow on the ground. Plain flat pure magenta background (#ff00ff), no magenta or pink in the figure itself.`);
      const r = await fetch(`${endpoint}/openai/v1/images/edits`, { method: 'POST', headers: { 'api-key': key }, body: f, signal: AbortSignal.timeout(300_000) });
      if (r.status === 429) { await new Promise(w => setTimeout(w, 1000 * (Number(r.headers.get('retry-after')) || 25))); continue; }
      const j = await r.json() as { data?: { b64_json: string }[]; error?: unknown }; if (!j.data) throw new Error(`${name} ${r.status} ${JSON.stringify(j.error)}`);
      writeFileSync(out, Buffer.from(j.data[0]!.b64_json, 'base64')); return console.log('drawn', name);
    }
  };
  await draw('pup_idle', PUP.pup_idle!, ['ref_k', 'ref_e']); await Promise.all(Object.entries(PUP).slice(1).map(([n, pose]) => draw(n, pose, ['pup_idle'])));
}
async function images() {
  const endpoint = az('cognitiveservices', 'account', 'show', '-n', RES, '-g', RG, '--query', 'properties.endpoint').replace(/\/$/, '');
  const key = az('cognitiveservices', 'account', 'keys', 'list', '-n', RES, '-g', RG, '--query', 'key1');
  const refs = ['k', 'e', 'n'].map(l => new Blob([readFileSync(join(root, `assets/raw/ref_${l}.png`))], { type: 'image/png' }));
  const todo = Object.entries({ ...MONSTERS, ...DIGITS }).filter(([l]) => !existsSync(join(root, `assets/raw/${l}.png`)));
  const tries: Record<string, number> = {};
  await Promise.all([0, 1].map(async () => {
    for (let job; (job = todo.shift()); ) {
      const [l, look] = job, f = new FormData();
      f.set('model', 'gpt-image-2'); f.set('size', '1024x1024'); f.set('quality', 'medium'); f.set('output_format', 'png');
      refs.forEach((b, i) => f.append('image[]', b, `ref${i}.png`));
      const kind = /\d/.test(l) ? 'digit' : 'letter';
      f.set('prompt', `The reference pictures show animals shaped like the capital letters K, E and N from a children's reading game. Draw ONE new character in exactly the same cartoon sticker style (thick dark outline, soft shading, big friendly eyes): ${look}. The ${kind} must be recognisable at a glance by a five-year-old. Whole figure, centred, plain uniform bright magenta background (#FF00FF), no shadow, no ground, no text, no other letters.`);
      const r = await fetch(`${endpoint}/openai/v1/images/edits`, { method: 'POST', headers: { 'api-key': key }, body: f, signal: AbortSignal.timeout(300_000) });
      // The deployment allows only a few pictures a minute (seen 2026-12-31): wait and put the job back.
      if (r.status === 429 && (tries[l] = (tries[l] ?? 0) + 1) < 12) { todo.push(job); await new Promise(w => setTimeout(w, 1000 * (Number(r.headers.get('retry-after')) || 25))); continue; }
      const j = await r.json() as { data?: { b64_json: string }[]; error?: unknown };
      if (!j.data) { console.error(l, r.status, JSON.stringify(j.error)); continue; }
      writeFileSync(join(root, `assets/raw/${l}.png`), Buffer.from(j.data[0]!.b64_json, 'base64')); console.log('drawn', l);
    }
  }));
}

const SOUNDS: Record<string, string> = { t: 't', d: 'də', g: 'ɡə', z: 'ts', ä: 'ɛː', ö: 'øː', ü: 'yː', j: 'jə', x: 'ks', q: 'kv', α: 'aʊ', ε: 'aɪ', σ: 'ʃ', χ: 'ç', χa: 'x' };
const SAME: Record<string, string> = { v: 'f', c: 'k', ß: 's', ι: 'i' }; // these sound like a letter that is already recorded
const WORDS = 'tiger tasse tomate dino delfin dose gabel gurke gitarre geist zebra zahn zitrone zug äpfel ärztin öl überraschung jacke jojo jaguar vogel vier computer clown qualle quadrat auto tor ente insel bär tür käse taxi hexe fuß hand strand stein schwein bein ziege fliege fest kanne schere beere eis reis buch milch drache koch'.split(' ');
const OWN = ['v_drumshow', 'v_rest', 'v_night', 'v_map', 'v_slide', 'v_slide_ask', 'v_slide_find', 'v_onemore', 'v_wait', 'v_gift', 'v_letter', 'v_fresh', 'v_ear_blend', 'v_ear_end', ...Object.keys(LINES).filter(k => /^v_(hu|bd|du|pt)_/.test(k))];
async function sounds() {
  const key = az('cognitiveservices', 'account', 'keys', 'list', '-n', SPEECH, '-g', RG, '--query', 'key1');
  const speak = (name: string, inner: string, more = '') => speakTo(join(root, `assets/sound/${name}.mp3`), inner, more);
  const speakTo = async (file: string, inner: string, more = '') => {
    const name = file; if (existsSync(file)) return;
    const r = await fetch('https://swedencentral.tts.speech.microsoft.com/cognitiveservices/v1', { method: 'POST',
      headers: { 'Ocp-Apim-Subscription-Key': key, 'content-type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3', 'user-agent': 'game' },
      body: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="de-AT"><voice name="de-AT-IngridNeural">${inner}</voice></speak>` });
    if (!r.ok) return console.error(name, r.status, await r.text());
    // the voice service leaves up to a second of silence behind each word, which would slow the game down
    const trim = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05';
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', 'pipe:0', '-af', `${trim},areverse,${trim},areverse,${more}apad=pad_dur=0.1,volume=5dB,alimiter=limit=0.9`, '-ar', '24000', '-ac', '1', '-b:a', '64k', file], { input: Buffer.from(await r.arrayBuffer()) });
  };
  for (const [l, ph] of Object.entries(SOUNDS)) await speak('l_' + l, `<prosody rate="-25%"><phoneme alphabet="ipa" ph="${ph}">${l}</phoneme></prosody>`, 'äöüjσχχa'.includes(l) ? 'atempo=0.5,' : '');
  for (const w of WORDS) await speak('w_' + w, `<prosody rate="-10%">${w[0]!.toUpperCase() + w.slice(1)}</prosody>`);
  for (const [k, t] of Object.entries({ ...Object.fromEntries(OWN.map(k => [k, LINES[k]!])), ...NUMBER_LINES, ...ABACUS_LINES })) await speak(k, k.startsWith('v_pt_') ? `<prosody pitch="+28%" rate="-4%">${t}</prosody>` : t); // the puppy has a voice of its own
  for (const [k, t] of Object.entries({ ...NUMBER_WORDS, ...BIG_NUMBERS })) await speak(k, `<prosody rate="-15%">${t}</prosody>`);
  for (const x of SYLLABLES) await speak('s_' + x, `<prosody rate="-20%">${x}</prosody>`);
  // for the drum: every syllable takes exactly 0.7 seconds, so that the strokes can fall with them
  const { BUILTIN } = await import('../src/words.ts'), { mkdtempSync } = await import('node:fs'), { tmpdir } = await import('node:os'), tmp = mkdtempSync(join(tmpdir(), 'cut-'));
  for (const b of BUILTIN) {
    const parts = cut(b.w), out = join(root, `assets/sound/y_${b.w}.mp3`); if (!parts || existsSync(out)) continue;
    const files: string[] = [];
    for (const [i, part] of parts.entries()) { const f = join(tmp, `${b.w}${i}.mp3`); await speakTo(f, `<prosody rate="-10%">${part}</prosody>`); const p = join(tmp, `${b.w}${i}.wav`); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', f, '-af', 'apad=whole_dur=0.7,atrim=0:0.7', p]); files.push('-i', p); }
    execFileSync('ffmpeg', ['-v', 'error', '-y', ...files, '-filter_complex', `concat=n=${parts.length}:v=0:a=1`, '-b:a', '64k', out]);
  }
  for (const [a, b] of Object.entries(SAME)) copyFileSync(join(root, `assets/sound/l_${b}.mp3`), join(root, `assets/sound/l_${a}.mp3`));
  copyFileSync(join(root, 'assets/sound/l_ü.mp3'), join(root, 'assets/sound/l_y.mp3'));
}
/** Takes the magenta away, also inside the letters, and unmixes it from the soft edges. */
function cutOut() {
  for (const l of Object.keys({ ...MONSTERS, ...DIGITS, ...PUP })) {
    const raw = join(root, `assets/raw/${l}.png`), out = join(root, `assets/img/${l}.avif`); if (!existsSync(raw) || existsSync(out)) continue;
    const N = 1024, px = execFileSync('magick', [raw, '-resize', `${N}x${N}!`, '-depth', '8', 'rgba:-'], { maxBuffer: 1e8 });
    for (let i = 0; i < px.length; i += 4) {
      const x = (i / 4) % N, y = (i / 4 / N) | 0;
      if (x < 10 || y < 10 || x > N - 11 || y > N - 11) { px[i + 3] = 0; continue; } // the model leaves a thin line along the picture's edge
      const r = px[i]!, g = px[i + 1]!, b = px[i + 2]!, m = (Math.min(r, b) - g) / 255;
      if (m < 0.4) continue; // pink and violet animals stay below this
      const a = m > 0.85 ? 0 : 1 - m;
      px[i] = a && Math.max(0, Math.min(255, (r - 255 * m) / a)); px[i + 1] = a && Math.min(255, g / a); px[i + 2] = a && Math.max(0, Math.min(255, (b - 255 * m) / a)); px[i + 3] = a * 255;
    }
    // cut to the figure itself: a hint of leftover background would keep magick's own trim from doing anything
    let x0 = N, y0 = N, x1 = 0, y1 = 0;
    for (let i = 0; i < N * N; i++) if (px[i * 4 + 3]! > 60) { const x = i % N, y = (i / N) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    console.log('cut', l, [x0, y0, x1, y1].map(v => Math.round((v / N) * 1000) / 10).join(' '));
    execFileSync('magick', ['-size', `${N}x${N}`, '-depth', '8', 'rgba:-', '-crop', `${x1 - x0 + 5}x${y1 - y0 + 5}+${x0 - 2}+${y0 - 2}`, '+repage', '-resize', '360x360', '-quality', '70', out], { input: px });
  }
}
if (what !== 'sound' && what !== 'cut') { await images(); await puppy(); }
if (what !== 'sound') cutOut();
const ten = join(root, 'assets/img/10.avif'), parts = ['1', '0'].map(d => join(root, `assets/img/${d}.avif`));
if (!existsSync(ten) && parts.every(p => existsSync(p))) execFileSync('magick', [...parts, '-background', 'none', '-gravity', 'south', '-resize', 'x300', '+smush', '-6', '-resize', '360x360', '-quality', '70', ten]);
if (what !== 'img' && what !== 'cut') await sounds();

// Violet (2026-12-31): the girl's figure, all in violet, scarf and rucksack too, so that the sisters can be told apart.
const GIRL = ['back', 'cheer', 'sit', 'slimed', 'w00', 'w01', 'w02', 'w10', 'w11', 'w12', 'w13', 'w20', 'w21', 'w22'];
if (what !== 'sound') for (const f of GIRL) {
  const from = join(root, `assets/img/girl_${f}.avif`), to = join(root, `assets/img/violet_${f}.avif`); if (existsSync(to)) continue;
  const [W, H] = execFileSync('magick', ['identify', '-format', '%w %h', from], { encoding: 'utf8' }).split(' ').map(Number) as [number, number];
  const px = execFileSync('magick', [from, '-depth', '8', 'rgba:-'], { maxBuffer: 1e8 });
  const at = (k: number) => [px[k * 4]!, px[k * 4 + 1]!, px[k * 4 + 2]!] as const, near = (k: number) => [k - 1, k + 1, k - W, k + W].filter(n => n >= 0 && n < W * H);
  // Only whole patches change colour: single yellow or red pixels belong to hair, tongue and cheeks.
  const paint = (is: (r: number, g: number, b: number, y: number) => boolean, share: number, edge: (r: number, g: number, b: number) => boolean, to: [number, number, number]) => {
    const seen = new Uint8Array(W * H), hit = new Uint8Array(W * H);
    for (let k = 0; k < W * H; k++) {
      if (seen[k] || !is(...at(k), Math.floor(k / W) / H)) continue;
      const patch = [k]; seen[k] = 1;
      for (let q = 0; q < patch.length; q++) for (const n of near(patch[q]!)) if (!seen[n] && is(...at(n), Math.floor(n / W) / H)) { seen[n] = 1; patch.push(n); }
      if (patch.length > W * H * share) for (const n of patch) hit[n] = 1;
    }
    for (let round = 0; round < 3; round++) { const more: number[] = []; for (let k = 0; k < W * H; k++) if (!hit[k] && near(k).some(n => hit[n]) && edge(...at(k))) more.push(k); for (const k of more) hit[k] = 1; }
    for (let k = 0; k < W * H; k++) if (hit[k]) { const light = Math.max(...at(k)) / 255; to.forEach((v, c) => { px[k * 4 + c] = Math.min(255, v * light); }); }
  };
  paint((r, g, b, y) => y > 0.36 && r > 140 && g > r * 0.68 && b < g * 0.35, 0.0008, (r, g, b) => r > b * 1.7 && r > 40 && g > r * 0.55, [150, 84, 226]);
  paint((r, g, b, y) => y > ({ cheer: 0.47, sit: 0.38 }[f] ?? 0.455) && y < 0.75 && r > 150 && g < r * 0.55 && b < r * 0.4, 0.0012, (r, g, b) => r > b * 1.8 && r > 40 && g < r * 0.62, [196, 128, 255]);
  paint((r, g, b, y) => y > 0.36 && b > r && b > g * 1.15 && g > 120, 0.002, () => false, [176, 112, 246]);
  execFileSync('magick', ['-size', `${W}x${H}`, '-depth', '8', 'rgba:-', '-quality', '75', to], { input: px });
}

// Teal: the same girl in turquoise, scarf and rucksack as before. Two sisters in violet could not be told apart at a glance.
if (what !== 'sound') for (const f of GIRL) {
  const from = join(root, `assets/img/girl_${f}.avif`), to = join(root, `assets/img/teal_${f}.avif`); if (existsSync(to)) continue;
  const [W, H] = execFileSync('magick', ['identify', '-format', '%w %h', from], { encoding: 'utf8' }).split(' ').map(Number) as [number, number], px = execFileSync('magick', [from, '-depth', '8', 'rgba:-'], { maxBuffer: 1e8 });
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i]!, g = px[i + 1]!, b = px[i + 2]!, y = Math.floor(i / 4 / W) / H, slime = f === 'slimed' && r > 200 && b < r * 0.85;
    if (y < 0.36 || slime || !(b > g * 1.18 && r > g * 1.08 && b > 45)) continue; // everything violet, dark or light
    const light = Math.max(r, b), pale = Math.min(1, g / light * 1.4); px[i] = light * (0.08 + 0.45 * pale); px[i + 1] = light * (0.72 + 0.24 * pale); px[i + 2] = light * (0.74 + 0.22 * pale);
  }
  execFileSync('magick', ['-size', `${W}x${H}`, '-depth', '8', 'rgba:-', '-quality', '75', to], { input: px });
}

// Au, Ei, Ie, Sch and Ch: the friends who make one sound together stand on one cloud.
if (what !== 'sound') for (const team of ['au', 'ei', 'ie', 'sch', 'ch']) {
  const out = join(root, `assets/img/team_${team}.avif`), parts = [...team].map(l => join(root, `assets/img/${l}.avif`)); if (existsSync(out) || !parts.every(p => existsSync(p))) continue;
  const w = team.length * 200 + 60;
  execFileSync('magick', ['-size', `${w}x330`, 'xc:none', '-fill', '#fff', '-stroke', '#10131c', '-strokewidth', '9', '-draw', `roundrectangle 8,206 ${w - 8},320 56,56`, '(', '-background', 'none', '-gravity', 'south', ...parts, '-resize', '190x250', '+smush', '-8', ')', '-gravity', 'south', '-geometry', '+0+34', '-composite', '-resize', '360x360', '-quality', '75', out]);
}
