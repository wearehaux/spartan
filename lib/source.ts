import { defineDocs } from 'fumadocs-mdx/macro';
import { loader } from 'fumadocs-core/source';
import { lucideIconsPlugin } from 'fumadocs-core/source/plugins/lucide-icons';
import { pageSchema } from 'fumadocs-core/source/schema';
import { z } from 'zod';

// Published design-system usage docs. content/archive holds the retired local project snapshots; it is not routed.
// The page header shows three optional facts: `figma` is the page's Figma URL ("Open in Figma"), `status` its badge, and
// `updated` the day its content last changed. The day is written by hand, because a package rename touches every file.
const docs = defineDocs({
  dir: 'content/docs',
  docs: { schema: pageSchema.extend({ figma: z.url().optional(), status: z.enum(['Ready', 'Draft']).optional(), updated: z.coerce.date().optional() }) },
});
// Section icons are Lucide names in meta.json and index frontmatter.
export const source = loader({ baseUrl: '/docs', source: docs.toFumadocsSource(), plugins: [lucideIconsPlugin()] });
