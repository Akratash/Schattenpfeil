// Asset-Pipeline: erzeugt die Karten aus tools/maps/.
// Grafiken, Musik und Sounds kommen aus dem Grafikpaket (tools/import-pack.mjs, liegt fertig in public/assets/pack/).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

for (const f of fs.readdirSync('tools/maps')) {
  if (f.endsWith('.mjs') && f !== 'lib.mjs') execFileSync(process.execPath, [`tools/maps/${f}`], { stdio: 'inherit' });
}
