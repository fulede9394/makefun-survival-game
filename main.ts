// Emberwood hand-in: gathers game/ and screenshots/ beside this file and
// assembles /output with the dossier the kit's library writes.
//
// Run locally as:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The grader runs it twice; both runs must produce identical bytes.

import { cp, mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const dossierLimits = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

async function assertNoHiddenEntries(dir, label) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('.')) {
      throw new Error(`refused: hidden entry ${label}/${entry.name}`);
    }
    if (entry.isDirectory()) await assertNoHiddenEntries(join(dir, entry.name), `${label}/${entry.name}`);
  }
}

async function assertScreenshots(dir) {
  const names = (await readdir(dir)).filter((n) => !n.startsWith('.')).sort();
  if (names.length < 3 || names.length > 4) {
    throw new Error(`refused: screenshots holds ${names.length} files, need 3 or 4`);
  }
  for (const name of names) {
    const info = await stat(join(dir, name));
    if (info.size > 262144) throw new Error(`refused: screenshot ${name} is ${info.size} bytes`);
  }
  return names;
}

async function stageEntry() {
  await mkdir(destination, { recursive: true });
  for (const entry of await readdir(destination)) {
    await rm(join(destination, entry), { recursive: true, force: true });
  }
  await mkdir(join(destination, 'game'), { recursive: true });
  await mkdir(join(destination, 'screenshots'), { recursive: true });
  await assertNoHiddenEntries(join(repoRoot, 'game'), 'game');
  await cp(join(repoRoot, 'game'), join(destination, 'game'), { recursive: true });
  const shotDir = join(repoRoot, 'screenshots');
  const shots = await assertScreenshots(shotDir);
  await cp(shotDir, join(destination, 'screenshots'), { recursive: true });
  return shots;
}

async function composeDossier() {
  let payload;
  try {
    payload = buildDossier(destination, dossierLimits);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refused (${err.limit ?? 'rule'}): ${err.message}`);
      process.exitCode = 1;
      return null;
    }
    throw err;
  }
  await writeFile(join(destination, 'dossier.json'), payload);
  return payload;
}

async function handIn() {
  const shots = await stageEntry();
  const payload = await composeDossier();
  if (payload === null) return;
  console.log(`Emberwood handed in: ${shots.length} screenshots, dossier ${payload.byteLength} bytes -> ${destination}`);
}

await handIn();
