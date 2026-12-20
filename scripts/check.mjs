import { readdir, readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { GAMES } from '../src/games/index.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = [path.join(root, 'server.mjs')];
const directories = ['src', 'tests', 'scripts'];

for (const directory of directories) {
  const pending = [path.join(root, directory)];
  while (pending.length > 0) {
    const current = pending.pop();
    const entries = await readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      const entryPath = path.join(current, entry.name);
      if (entry.isDirectory()) pending.push(entryPath);
      else if (/\.(?:js|mjs)$/.test(entry.name)) files.push(entryPath);
    }
  }
}

for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}

const html = await readFile(path.join(root, 'index.html'), 'utf8');
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
if (duplicateIds.length > 0) throw new Error(`Doppelte HTML-IDs: ${duplicateIds.join(', ')}`);

const main = await readFile(path.join(root, 'src/main.js'), 'utf8');
const referencedIds = [...main.matchAll(/byId\('([^']+)'\)/g)].map((match) => match[1]);
const missingIds = referencedIds.filter((id) => !ids.includes(id));
if (missingIds.length > 0) throw new Error(`Fehlende HTML-IDs: ${missingIds.join(', ')}`);

if (GAMES.length !== 10) throw new Error(`Erwartet werden 10 Spiele, gefunden: ${GAMES.length}`);
const missingIcons = GAMES.filter((game) => game.icon && !ids.includes(game.icon)).map((game) => game.icon);
if (missingIcons.length > 0) throw new Error(`Fehlende Katalog-Icons: ${missingIcons.join(', ')}`);
const incompleteCards = GAMES.filter((game) => !game.featured && (!game.cardTag || !game.cardDuration || !game.cardSkill || !game.icon));
if (incompleteCards.length > 0) throw new Error(`Unvollständige Katalogkarten: ${incompleteCards.map((game) => game.id).join(', ')}`);

const localReferences = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((match) => match[1]);
for (const reference of localReferences) {
  await access(path.join(root, reference));
}

const css = await readFile(path.join(root, 'styles.css'), 'utf8');
let depth = 0;
let quote = null;
let escaped = false;
for (const character of css) {
  if (escaped) {
    escaped = false;
    continue;
  }
  if (character === '\\') {
    escaped = true;
    continue;
  }
  if (quote) {
    if (character === quote) quote = null;
    continue;
  }
  if (character === '"' || character === "'") {
    quote = character;
    continue;
  }
  if (character === '{') depth += 1;
  if (character === '}') depth -= 1;
  if (depth < 0) throw new Error('CSS enthält eine zusätzliche schließende Klammer.');
}
if (depth !== 0 || quote) throw new Error('CSS-Klammern oder Strings sind nicht geschlossen.');

console.log(`Geprüft: ${files.length} JavaScript-Dateien, ${GAMES.length} Spiele, ${ids.length} HTML-IDs, ${localReferences.length} lokale Referenzen und CSS-Struktur.`);
