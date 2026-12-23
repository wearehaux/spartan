import { notFound } from 'next/navigation';
import { DocsBody } from 'fumadocs-ui/layouts/docs/page';
import { TOCProvider } from 'fumadocs-ui/components/toc';
import { source } from '@/lib/source';
import { neighbours } from '@/lib/docs-nav';
import { getMDXComponents } from '@/components/mdx';
import { PageHeader, Pager } from '@/components/docs/page-parts';
import { RailToc } from '@/components/docs/rail-toc';

/** The section name above the title: the library, or Getting started for the shared pages. */
const eyebrowFor = (url: string) => (url.startsWith('/docs/components') ? 'Components' : url.startsWith('/docs/templates') ? 'Templates' : 'Getting started');

export default async function Page({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params;
  const page = source.getPage(slug);
  if (!page) notFound();
  const Body = page.data.body;
  const { prev, next } = neighbours(source.pageTree, page.url);
  return (
    <TOCProvider toc={page.data.toc}>
      <article className="sp-docs-main">
        <PageHeader eyebrow={eyebrowFor(page.url)} title={page.data.title} description={page.data.description} figma={page.data.figma} />
        <DocsBody className="sp-docs-prose">
          <Body components={getMDXComponents()} />
        </DocsBody>
        <Pager prev={prev} next={next} />
      </article>
      <RailToc />
    </TOCProvider>
  );
}

export function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params;
  const page = source.getPage(slug);
  if (!page) notFound();
  return { title: page.data.title, description: page.data.description };
}
