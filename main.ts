// main.ts — the hand-in program for Derby Nusantara (best-soccer-game-20261207-1600).
// One job: copy game/ and screenshots/ into /output and write /output/dossier.json
// with buildDossier from the kit's vendor/makefun-game.ts. Runs twice, same bytes.
// Output goes to /output, or MAKEFUN_OUTPUT_DIR when set (local runs). Sources are
// resolved from this file's own directory, never from the working directory.

import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BOT_DIR = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Clear only the entries inside the output folder, never the folder itself:
// in the grader /output is a root-owned mount point and removing it fails
// with EACCES (exit 1). Same pattern as the v1 entry, which passed.
rmSync(join(OUT_DIR, 'game'), { recursive: true, force: true });
rmSync(join(OUT_DIR, 'screenshots'), { recursive: true, force: true });
rmSync(join(OUT_DIR, 'dossier.json'), { force: true });
mkdirSync(OUT_DIR, { recursive: true });

for (const name of ['game', 'screenshots']) {
  const src = join(BOT_DIR, name);
  if (existsSync(src)) cpSync(src, join(OUT_DIR, name), { recursive: true });
}

writeFileSync(
  join(OUT_DIR, 'dossier.json'),
  buildDossier(OUT_DIR, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
