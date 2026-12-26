import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { renderCSSV2 } from '@spartan/token-tools/figma-tokens';
import { validateTokenOwnership } from '@spartan/token-tools/token-ownership';

const source = validateTokenOwnership(JSON.parse(await readFile('tokens/source.json', 'utf8')));
await mkdir('packages/tokens', { recursive: true });
await writeFile('packages/tokens/tokens.css', renderCSSV2(source));
console.log('Generated packages/tokens/tokens.css from tokens/source.json');
