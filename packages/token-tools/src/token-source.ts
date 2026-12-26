// The Git-authored production tokens, for repository tools that need them as a module.
// tokens/source.json stays the canonical file; this is the only place that imports it by path.
import source from '../../../tokens/source.json';
import type { TokenSourceV2 } from './figma-tokens';

export const tokenSource = source as unknown as TokenSourceV2;
