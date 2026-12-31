# Lautundzahlinge

Ein Lernspiel für den Browser: Laute fangen, Wörter lesen, zählen und rechnen. Ich habe es für meine Kinder gebaut,
auf der Grundlage von **[Lautlinge](https://lautlinge.mariozechner.at/)** von **Mario Zechner**.

![Startbild mit den drei Spielen ABC, 123 und Rechenrahmen](docs/screenshots/start.jpg)

## Danke, Mario

Die Idee, die Lautlinge und das ganze Lernkonzept stammen von [Mario Zechner](https://mariozechner.at/): Laute statt
Buchstabennamen, eine Welt zum Herumlaufen, Tore, die sich mit gelesenen Wörtern öffnen, und viele kleine Spiele dazwischen.

Mario hat seine Seite als schlichtes JavaScript ausgeliefert, ohne Framework, nicht minifiziert und mit Kommentaren.
Nur deshalb konnte ich nachlesen, wie das Spiel funktioniert, daraus lernen und es für meine Kinder weiterbauen.
Das ist nicht selbstverständlich. Danke, Mario!

Mario, falls dir hier etwas nicht passt, sag Bescheid, dann nehme ich es sofort raus.

## Was dazugekommen ist

| | |
|---|---|
| ![Wörter bauen am Tor](docs/screenshots/tor.jpg) | ![Rechnen am Tor](docs/screenshots/zahlentor.jpg) |
| **ABC:** das ganze Alphabet mit Umlauten und ß, dazu Au, Ei, Ie, Sch und Ch | **123:** zählen, plus und minus bis 100, mit Mengenbildern |
| ![Der Rechenrahmen](docs/screenshots/rechenrahmen.jpg) | ![Die Elternseite](docs/screenshots/eltern.jpg) |
| **Rechenrahmen:** dreizehn Stufen bis 100 und freies Schieben | **Elternseite:** eigene Wörter, Fotos, Aufnahmen und Schwierigkeit |

- Die Wörter kommen zufällig und passend zur Schwierigkeit. Jedes Wort kann ein eigenes Foto und eine eigene Aufnahme bekommen.
- Neue kleine Spiele: Laute zusammenrutschen lassen, Wörter nur hören, Mengen auf einen Blick, Zahlenstrahl, Zahlendreher.
- Ein Spielstand je Kind, dazu ein Gast. Die Stände liegen am Server und lassen sich einzeln zurücksetzen.
- Die Trommel zeigt ihre Regel jetzt vor, statt sie nur zu sagen.
- Der Ton soll am iPhone auch bei stummgeschaltetem Gerät laufen. Am echten iPhone ist das noch nicht bestätigt.
- Nach dem ersten Laden geht das Spiel auch ohne Netz.
- Die Eltern sehen, was ein Kind sicher kann, woran es übt und wo es hängt.

![Die Spielwelt](docs/screenshots/welt.jpg)

## Was hier fehlt, und warum

Marios Sprachaufnahmen, Zeichnungen und App-Icons sind **nicht** in diesem Repo, ebenso wenig Bilder, die daraus
abgeleitet sind. Sie gehören ihm. Welche Dateien das sind, steht in [`assets/.gitignore`](assets/.gitignore).
Auf den Screenshots oben sind seine Figuren zu sehen.

Das heißt: Aus dem Repo allein entsteht kein vollständiges Spiel. Es baut und startet, aber viele Bilder und Töne
fehlen, und zwei Tests melden das auch.

Dabei sind nur die neuen Teile: Laute, Wörter, Zahlen und Sätze aus einer Computerstimme (Azure Speech), die mit
einem Bildmodell gezeichneten neuen Buchstaben und Ziffern und die Schrift [Andika](https://software.sil.org/andika/)
(SIL Open Font License).

Fotos, Aufnahmen, Namen und Spielstände aus der Familie liegen nur auf dem eigenen Server und waren nie im Repo.

## Starten

Braucht ein aktuelles Node.js, das TypeScript direkt ausführt.

```sh
npm install
npm run build
LAUTLINGE_DATA=./.data LAUTLINGE_WEB=./dist LAUTLINGE_PORT=4495 npm start
```

Das Spiel liegt dann auf `http://127.0.0.1:4495`, die Elternseite unter `/eltern`.
Der Server hat **keine Anmeldung**. Er gehört ins Heimnetz oder in ein VPN, nicht ins offene Internet.

## Aufbau

- `src/game.ts`: das Spiel, eine Portierung von Marios Code nach TypeScript (ohne Typprüfung)
- `src/words.ts`: Laute, Wörter und Schwierigkeit
- `src/numbers.ts` und `src/abacus.ts`: Zahlenspiel und Rechenrahmen
- `src/parents.ts`: die Elternseite
- `server/serve.ts`: kleiner Server ohne Framework für Einstellungen, Fotos, Aufnahmen und Spielstände
- `ops/`: bauen, ausliefern, Bilder und Töne erzeugen. Eigene Adressen stehen in `ops/.env.local`, die nicht im Repo ist
- `npm test` prüft die Regeln, `node test/play.ts` spielt alles in Chrome durch

## Rechte

Es gibt keine Lizenz. Idee, Figuren und Grundlage des Codes stammen von Mario Zechner. Wer etwas davon verwenden will,
fragt bitte zuerst ihn.
