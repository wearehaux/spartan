// Copies the generated CSS from the installed @spartan/tokens package, so @spartan/components/tokens.css keeps working.
import { copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

copyFileSync(fileURLToPath(import.meta.resolve('@spartan/tokens/tokens.css')), new URL('../dist/tokens.css', import.meta.url));
