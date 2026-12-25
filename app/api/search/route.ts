import { createFromSource } from 'fumadocs-core/search/server';
import { source } from '@/lib/source';

// Search index of the published docs pages, exported as a static file. The search dialog loads it and searches in the browser.
export const revalidate = false;
export const { staticGET: GET } = createFromSource(source);
