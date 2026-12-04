# Schattenpfeil

Action-Adventure im Stil der 16-Bit-Zeit: Nyra, die Schattenläuferin, zieht mit ihrem Bogen durch acht Länder.
Ausbauplan: siehe Design-Dokument im Projekt („Schattenpfeil – Ausbauplan auf SNES-Niveau“).

## Stand

**Meilenstein 1, Teil 1 · Goldhainwald.** Neuer Look mit dem Ninja-Adventure-Paket, Titelbild, eine große Waldkarte mit Wegen, Teichen, Schildern und drei Truhen (je eine Verbesserung zur Wahl). Gegner: Wolf (jagt), Kobold (wirft aus der Distanz), Gnoll (stürmt nach kurzem Ausholen). Herzen in Vierteln, Gold, Energie, Erfahrung und Stufen (ab Stufe 6 der ultimative Pfeil), Speichern alle paar Sekunden. Texte (Dialoge, Truhenwahl) liegen als scharfe HTML-Ebene über dem Spiel (`src/ui/Overlay.ts`), das Spielbild wird ganzzahlig vergrößert.

Als Nächstes: Teil 2 (Dorf Mondhain mit Leuten und Händler), Teil 3 (erste Höhle mit Boss Grimmzahn).

## Spielen

- **Am Handy:** Unter *Actions* → letzter Lauf von „Build“ → Artefakt `schattenpfeil-apk` herunterladen, entpacken, APK installieren.
- **Im Browser:** Artefakt `schattenpfeil-web` herunterladen und den Ordner mit einem lokalen Webserver öffnen, z. B. `npx serve dist`.

| Aktion | Tastatur | Gamepad | Touch |
| --- | --- | --- | --- |
| Laufen | WASD / Pfeile | linker Stick / Steuerkreuz | linke Bildschirmhälfte ziehen |
| Schießen (mit Zielhilfe) | Leertaste / J halten | A / R2 | Knopf „Schuss“ halten |
| Rolle | L / Shift | B / L1 | Knopf „Rolle“ |
| Pfeilhagel | K | X / Y | Knopf „Hagel“ |
| Ultimativer Pfeil (ab Stufe 6, 1× pro Minute) | U | R1 | Knopf „Ulti“ antippen oder in Zielrichtung ziehen |
| Ton an/aus | M | – | Lautsprecher oben rechts |
| Dialog weiter | Leertaste / Enter / E | A | Tippen |

## Entwickeln

Voraussetzung: Node.js 24.

```bash
npm install
npm run dev        # startet unter http://localhost:5173
npm run build      # Assets erzeugen, Typen prüfen, nach dist/ bauen
```

APK lokal bauen (braucht Android SDK und Java 21): `npm run android:sync`, danach `cd android && ./gradlew assembleDebug`.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `src/scenes/` | Szenen: Laden, Titel, Welt, Anzeige (HUD und Touch) |
| `src/objects/` | Spielfiguren: Nyra, Gegner |
| `src/systems/` | Steuerung (Tastatur, Gamepad, Touch), Speichern, Text |
| `src/config/` | Grundwerte, Gegner, Verbesserungen, Deko-Objekte |
| `tools/` | `import-pack.mjs` holt die benötigten Dateien aus dem Grafikpaket, `maps/*.mjs` erzeugen die Karten (`npm run assets`) |
| `public/assets/` | Grafiken, Musik, Sounds (`pack/`) und Karten (`maps/`) |
| `data/` | Ab Meilenstein 1: Gegner, Gegenstände, Dialoge als JSON |
| `docs/` | Anleitungen und Credits |
| `original/` | Schattenpfeil v1 zum Vergleich |
| `android/` | Android-Projekt (Capacitor) |

Karten sind Tiled-JSON und lassen sich mit [Tiled](https://www.mapeditor.org/) ansehen. Sie werden aber per Skript erzeugt (`tools/maps/`), Änderungen also dort machen. Ebenen: `Boden`, `Wasser`, `Kollision`, `Objekte` (Startpunkt, Deko, Truhen, Schilder, Gegnerzonen).

Grafikpaket neu einlesen (nur nötig, wenn weitere Dateien gebraucht werden): Paket von itch.io laden, entpacken, dann `node tools/import-pack.mjs "<Pfad>/Ninja Adventure - Asset Pack"`.
