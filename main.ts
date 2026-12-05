// STARLIGHT DRIFT — the hand-in program (Node 22, standard library only).
// It copies this directory's game/ and screenshots/ beside it to /output and
// writes /output/dossier.json with the vendored make.fun library, the summary
// the judge reads. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output:
//   cd entry && mkdir -p ../out && MAKEFUN_OUTPUT_DIR=../out node main.ts
//
// Before the dossier is written it prints a manifest of everything handed
// in — every game file and screenshot with its path and byte size — so a
// local run shows exactly what the entry contains.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// ---- hand-in manifest: this block is original to this session's build ----
// Walk a directory and return every file under it with its path relative to
// the directory and its size in bytes, sorted so the listing is stable.
function listFiles(root: string): { path: string; bytes: number }[] {
  const found: { path: string; bytes: number }[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) found.push({ path: relative(root, full), bytes: statSync(full).size });
    }
  };
  walk(root);
  found.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  return found;
}

function printManifest(): void {
  const gameFiles = listFiles(join(out, 'game'));
  const shotFiles = existsSync(join(out, 'screenshots')) ? listFiles(join(out, 'screenshots')) : [];
  const lines: string[] = ['STARLIGHT DRIFT hand-in manifest:'];
  for (const f of gameFiles) lines.push(`  game/${f.path} — ${f.bytes} bytes`);
  for (const f of shotFiles) lines.push(`  screenshots/${f.path} — ${f.bytes} bytes`);
  const gameBytes = gameFiles.reduce((sum, f) => sum + f.bytes, 0);
  const shotBytes = shotFiles.reduce((sum, f) => sum + f.bytes, 0);
  lines.push(`  totals: ${gameFiles.length} game files (${gameBytes} bytes), ${shotFiles.length} screenshots (${shotBytes} bytes)`);
  console.log(lines.join('\n'));
}

printManifest();

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files, in all,
// or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier.json written (${statSync(join(out, 'dossier.json')).size} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; list every refusal this run
  // can find, each with the path and the cap it breaks, then exit 1.
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: a compact checker written for this entry ----
// Every refusal buildDossier would make of the copied tree, one line each:
// a cap with the path over it and what was measured, or another rule a file
// breaks. Reads only directory listings and each screenshot's first bytes.
function dossierRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const maxFiles = caps.game_max_files ?? Infinity;
  const maxBytes = caps.game_max_bytes ?? Infinity;
  const maxPath = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
  const files: { path: string; bytes: number }[] = [];
  let entries = 0;
  const stack: string[] = [''];
  if (!existsSync(gameDir)) {
    found.push('dossier: game/ is missing (it is a directory of static files, its index.html at its root)');
  } else {
    while (stack.length > 0) {
      const rel = stack.pop()!;
      for (const e of readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true })) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(path) > maxPath) found.push(`dossier cap: game/${path} is a path over ${maxPath} bytes`);
        entries++;
        const full = join(gameDir, path);
        if (e.isDirectory()) stack.push(path);
        else if (e.isFile()) files.push({ path, bytes: lstatSync(full).size });
        else found.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
    if (entries > maxFiles) found.push(`dossier cap: game/ has ${entries} files and directories (max ${maxFiles})`);
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > maxBytes) found.push(`dossier cap: game/'s files come to ${total} bytes (max ${maxBytes})`);
    const index = files.find((f) => f.path === 'index.html');
    if (!index) found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (index.bytes > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: game/index.html is ${index.bytes} bytes (max ${INDEX_HTML_MAX_BYTES})`);
  }

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${shots.length} files (max ${maxShots}): ${shots.join(', ')}`);
    for (const name of shots) {
      const full = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      if (lstatSync(full).size > maxShotBytes) found.push(`dossier cap: screenshots/${name} is over ${maxShotBytes} bytes`);
    }
  }
  return found;
}

function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = dossierRefusals(dir, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still
    // name what it refused.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} ${found.length === 1 ? 'reason' : 'reasons'}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
