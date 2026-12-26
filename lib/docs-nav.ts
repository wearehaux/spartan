import type * as PageTree from 'fumadocs-core/page-tree';

/**
 * How the docs sidebar and pager read the page tree. The tree is the single source: order, titles and icons come from
 * the meta.json files and page frontmatter in content/docs. Each top-level folder is a section with an Overview page
 * (its index) and its other pages. Pure functions, so the server (pager) and the client (sidebar) agree.
 */
export type NavPage = { label: React.ReactNode; url: string };
export type NavSection = NavPage & { icon?: React.ReactNode; pages: NavPage[] };

const OVERVIEW = 'Overview';

/** A nested folder counts as one page: its index. */
const toPages = (nodes: PageTree.Node[]): PageTree.Item[] => nodes.flatMap(n => (n.type === 'page' ? [n] : n.type === 'folder' && n.index ? [n.index] : []));

export function navSections(tree: PageTree.Root): NavSection[] {
  return tree.children.flatMap((node): NavSection[] => {
    if (node.type === 'page') return [{ label: OVERVIEW, url: node.url, icon: node.icon, pages: [] }];
    if (node.type !== 'folder' || !node.index) return [];
    const { index } = node;
    const rest = toPages(node.children).filter(p => p.url !== index.url);
    return [{ label: node.name, url: index.url, icon: node.icon, pages: [{ label: OVERVIEW, url: index.url }, ...rest.map(p => ({ label: p.name, url: p.url }))] }];
  });
}

/** True for a section's own pages. The docs home has no pages below it, so it only matches itself. */
export const inSection = (section: NavSection, pathname: string) =>
  pathname === section.url || (section.pages.length > 0 && pathname.startsWith(`${section.url}/`));

/** The page before and after a URL, in sidebar order. An Overview of another section is named after that section. */
export function neighbours(tree: PageTree.Root, pathname: string): { prev: NavPage | null; next: NavPage | null } {
  const sections = navSections(tree);
  const list = sections.flatMap(section => (section.pages.length ? section.pages : [section]).map(page => ({ section, page })));
  const i = list.findIndex(entry => entry.page.url === pathname);
  if (i < 0) return { prev: null, next: null };
  const name = (entry: (typeof list)[number] | undefined): NavPage | null => {
    if (!entry) return null;
    const { section, page } = entry;
    return section !== list[i].section && page.url === section.url ? { label: section.label, url: page.url } : page;
  };
  return { prev: name(list[i - 1]), next: name(list[i + 1]) };
}
