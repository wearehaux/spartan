import { defineDocs } from 'fumadocs-mdx/macro';
import { loader } from 'fumadocs-core/source';
import { pageSchema } from 'fumadocs-core/source/schema';

// Published design-system usage docs. content/archive holds the retired local project snapshots; it is not routed.
// `figma` is the page's Figma component URL. It shows as the "Figma component" link in the page header.
const docs = defineDocs({
  dir: 'content/docs',
  docs: { schema: pageSchema.extend({ figma: pageSchema.shape.description }) },
});
export const source = loader({ baseUrl: '/docs', source: docs.toFumadocsSource() });
