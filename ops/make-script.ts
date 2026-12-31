// Writes docs/SPRECHTEXT.md, the script for recording everything oneself. `node ops/make-script.ts`
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ABACUS_LINES, BIG_NUMBERS, HOW, LINES, NUMBER_LINES, NUMBER_WORDS } from '../src/lines.ts';
import { label, ORDER, SYLLABLES } from '../src/words.ts';
const root = join(import.meta.dirname, '..'), keys = readdirSync(join(root, 'assets/sound')).map(f => f.slice(0, -4).normalize('NFC')).sort((a, b) => a.localeCompare(b, 'de'));
const title = (w: string) => w[0]!.toUpperCase() + w.slice(1), words = (p: string) => keys.filter(k => k.startsWith(p)).map(k => title(k.slice(2)));
writeFileSync(join(root, 'docs/SPRECHTEXT.md'), `# Lautlinge: Sprechtext

Einsprechen geht direkt im Spiel unter \`/eltern#stimme\`, Zeile für Zeile. Diese Liste ist zum Mitlesen.

## Sätze (${Object.keys(LINES).length})

${Object.values(LINES).map((t, i) => `${i + 1}. ${t}`).join('\n')}

## Sätze im Zahlenspiel (${Object.keys(NUMBER_LINES).length})

${Object.values(NUMBER_LINES).map((t, i) => `${i + 1}. ${t}`).join('\n')}

## Sätze am Rechenrahmen (${Object.keys(ABACUS_LINES).length})

${Object.values(ABACUS_LINES).map((t, i) => `${i + 1}. ${t}`).join('\n')}

## Zahlen (${Object.keys({ ...NUMBER_WORDS, ...BIG_NUMBERS }).length})

${Object.values({ ...NUMBER_WORDS, ...BIG_NUMBERS }).join(', ')}

## Laute (${ORDER.length})

Immer der Laut, nie der Name des Buchstabens.

${[...ORDER].map(l => `- **${label(l)}**: ${HOW[l]}`).join('\n')}

## Silben (${SYLLABLES.length})

${SYLLABLES.map(title).join(', ')}

## Wörter (${words('w_').length})

${words('w_').join(', ')}

## Wörter gedehnt (${words('x_').length})

Langsam, die Laute gehen ineinander über, zum Beispiel „Mmmaaammmaaa“.

${words('x_').join(', ')}
`);
