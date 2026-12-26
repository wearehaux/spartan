import { notFound } from 'next/navigation';
import { DocsBody } from 'fumadocs-ui/layouts/docs/page';
import { TOCProvider } from 'fumadocs-ui/components/toc';
import { source } from '@/lib/source';
import { neighbours } from '@/lib/docs-nav';
import { getMDXComponents } from '@/components/mdx';
import { Hero, MadeBy } from '@/components/docs/home';
import { Feedback, PageHeader, Pager } from '@/components/docs/page-parts';
import { PageTabs } from '@/components/docs/page-tabs';
import { PageToc, PageTocMenu } from '@/components/docs/page-toc';

type DocsPage = NonNullable<ReturnType<typeof source.getPage>>;

/** A folder whose index has a `tab` is one page over several routes. Tabs with no page yet are left out. */
function tabsOf(page: DocsPage): { index: DocsPage; tabs: DocsPage[] } | null {
  if (!page.data.tab) return null;
  const parent = source.getPage(page.slugs.slice(0, -1));
  const index = parent?.data.tab ? parent : page;
  const order = ['Examples', 'Code', 'Guidelines', 'Changelog'];
  const tabs = source
    .getPages()
    .filter(p => p.data.tab && (p.url === index.url || p.url.startsWith(`${index.url}/`)))
    .sort((a, b) => order.indexOf(a.data.tab!) - order.indexOf(b.data.tab!));
  return { index, tabs };
}

export default async function Page({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params;
  const page = source.getPage(slug);
  if (!page) notFound();
  const Body = page.data.body;
  const { prev, next } = neighbours(source.pageTree, page.url);
  const split = tabsOf(page);
  const head = (split?.index ?? page).data;
  const home = page.slugs.length === 0;
  const toc = home ? page.data.toc : [...(split ? page.data.toc.filter(item => item.depth === 2) : page.data.toc), { title: 'Feedback', url: '#feedback', depth: 2 }];
  return (
    <TOCProvider toc={toc}>
      <main className="sp-docs-panel" data-home={home ? '' : undefined}>
        {home ? <Hero /> : null}
        <article className="sp-docs-main">
          {home ? null : (
            <div className="sp-page-top">
              <PageHeader title={head.title} description={head.description} figma={head.figma} status={head.status} updated={head.updated} />
              {split ? <PageTabs moved={split.index.data.moved} tabs={split.tabs.map(t => ({ label: t.data.tab!, url: t.url, ids: t.data.toc.map(i => i.url.slice(1)) }))} /> : null}
            </div>
          )}
          <PageTocMenu />
          <DocsBody className="sp-docs-prose">
            <Body components={getMDXComponents()} />
          </DocsBody>
          {home ? <MadeBy /> : <Feedback title={page.data.title} url={page.url} />}
          {split ? null : <Pager prev={prev} next={next} />}
        </article>
        <PageToc />
      </main>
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
  // The home page's title is the site's name, so it does not repeat after the bar.
  return { title: page.slugs.length ? page.data.title : { absolute: page.data.title }, description: page.data.description };
}
