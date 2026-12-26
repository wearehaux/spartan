import { defineDocs } from 'fumadocs-mdx/macro';
import { loader } from 'fumadocs-core/source';
import { lucideIconsPlugin } from 'fumadocs-core/source/plugins/lucide-icons';
import { pageSchema } from 'fumadocs-core/source/schema';
import { applyMdxPreset } from 'fumadocs-mdx/config';
import { rehypeCodeDefaultOptions } from 'fumadocs-core/mdx-plugins';
import { z } from 'zod';
import { codeThemes } from './code-theme';

// Published design-system usage docs. content/archive holds the retired local project snapshots; it is not routed.
// The page header shows three optional facts: `figma` is the page's Figma URL ("Open in Figma"), `status` its badge, and
// `updated` the day its content last changed. The day is written by hand, because a package rename touches every file.
// `tab` names a page's tab when a folder is one page split over tabs; its header facts come from the folder's index,
// and so does `moved`: old section ids and the section that replaced each, so existing links keep working.
const docs = defineDocs({
  dir: 'content/docs',
  docs: {
    mdxOptions: applyMdxPreset({
      rehypeCodeOptions: {
        ...rehypeCodeDefaultOptions,
        themes: codeThemes,
        // The code block header names the language.
        transformers: [...(rehypeCodeDefaultOptions.transformers ?? []), { name: 'spartan:lang', pre(node) { node.properties['data-lang'] = this.options.lang; } }],
      },
    }),
    schema: pageSchema.extend({ tab: z.string().optional(), moved: z.record(z.string(), z.string()).optional(), figma: z.url().optional(), status: z.enum(['Ready', 'Draft']).optional(), updated: z.coerce.date().optional() }),
  },
});
// Section icons are Lucide names in meta.json and index frontmatter.
export const source = loader({ baseUrl: '/docs', source: docs.toFumadocsSource(), plugins: [lucideIconsPlugin()] });
