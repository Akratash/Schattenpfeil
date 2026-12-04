// Asset-Pipeline: erzeugt eigene Figuren (tools/sprites/) und die Karten (tools/maps/).
// Grafiken, Musik und Sounds kommen aus dem Grafikpaket (tools/import-pack.mjs, liegt fertig in public/assets/pack/).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

for (const dir of ['tools/sprites', 'tools/maps']) {
  for (const f of fs.readdirSync(dir)) {
    if (f.endsWith('.mjs') && f !== 'lib.mjs') execFileSync(process.execPath, [`${dir}/${f}`], { stdio: 'inherit' });
  }
}
