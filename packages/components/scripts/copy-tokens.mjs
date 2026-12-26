// Copies the generated CSS from the installed @iroshandezilva/spartan-tokens package, so @iroshandezilva/spartan-components/tokens.css keeps working.
import { copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

copyFileSync(fileURLToPath(import.meta.resolve('@iroshandezilva/spartan-tokens/tokens.css')), new URL('../dist/tokens.css', import.meta.url));
