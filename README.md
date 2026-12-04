# Schattenpfeil

Action-Adventure im Stil der 16-Bit-Zeit: Nyra, die Schattenläuferin, zieht mit ihrem Bogen durch acht Länder.
Ausbauplan: siehe Design-Dokument im Projekt („Schattenpfeil – Ausbauplan auf SNES-Niveau“).

## Stand

**Meilenstein 0 · Fundament.** Nyra läuft und schießt auf einer Testkarte. Noch keine echten Gegner, keine Story, Platzhalter-Grafik.

## Spielen

- **Am Handy:** Unter *Actions* → letzter Lauf von „Build“ → Artefakt `schattenpfeil-apk` herunterladen, entpacken, APK installieren.
- **Im Browser:** Artefakt `schattenpfeil-web` herunterladen und den Ordner mit einem lokalen Webserver öffnen, z. B. `npx serve dist`.

| Aktion | Tastatur | Gamepad | Touch |
| --- | --- | --- | --- |
| Laufen | WASD / Pfeile | linker Stick / Steuerkreuz | linke Bildschirmhälfte ziehen |
| Schießen (mit Zielhilfe) | Leertaste / J halten | A / R2 | Knopf „Schuss“ halten |
| Rolle | L / Shift | B / L1 | Knopf „Rolle“ |
| Pfeilhagel | K | X / Y | Knopf „Hagel“ |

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
| `src/objects/` | Spielfiguren: Nyra, Übungspuppe |
| `src/systems/` | Steuerung (Tastatur, Gamepad, Touch), Speichern, Text |
| `src/config/` | Grundwerte wie Tempo, Schaden, Energie |
| `tools/` | Asset-Pipeline: erzeugt Spritesheets, Tilesets und Testkarte (`npm run assets`) |
| `public/assets/` | Erzeugte und eingebundene Grafiken, Karten, später Musik |
| `data/` | Ab Meilenstein 1: Gegner, Gegenstände, Dialoge als JSON |
| `docs/` | Anleitungen und Credits |
| `original/` | Schattenpfeil v1 zum Vergleich |
| `android/` | Android-Projekt (Capacitor) |

Karten werden mit [Tiled](https://www.mapeditor.org/) bearbeitet: `public/assets/maps/*.json` öffnen. Ebenen: `Boden`, `Hindernisse` (Kacheln mit Eigenschaft `collides`), `Objekte` (Startpunkt, Puppen, Schilder).
