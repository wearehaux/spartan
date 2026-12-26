// Copies the SVG masks the component styles load (src/components/<name>/assets) beside the emitted styles.
// Only that folder ships: story-only icons live in story-icons and stay in the repository.
import { cpSync, existsSync, readdirSync } from 'node:fs';

const src = new URL('../src/components/', import.meta.url);
const dist = new URL('../dist/components/', import.meta.url);
for (const component of readdirSync(src)) {
  const assets = new URL(`${component}/assets/`, src);
  if (!existsSync(assets)) continue;
  for (const file of readdirSync(assets)) if (file.endsWith('.svg')) cpSync(new URL(file, assets), new URL(`${component}/assets/${file}`, dist));
}
