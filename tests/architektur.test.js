// docs/architektur.md muss jede Datei kennen, die Code, Skripte oder Steuerung ausmacht (Pflegeregeln oben in der Karte)
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';

const map = readFileSync('docs/architektur.md', 'utf8');

function files(dir, ext) {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile() && e.name.endsWith(ext))
    .map((e) => join(e.parentPath ?? e.path, e.name));
}

const all = [
  ...files('src', '.js'),
  ...files('scripts', '.mjs'),
  ...files('scripts', '.sh'),
  ...files('directives', '.md'),
  ...files('.claude/agents', '.md'),
];

describe('Architektur-Karte', () => {
  it.each(all)('%s steht in docs/architektur.md', (file) => {
    const name = basename(file).replace(/\.(js|mjs|md|sh)$/, '');
    expect(map.includes(name), `${file} fehlt in docs/architektur.md`).toBe(true);
  });
});
