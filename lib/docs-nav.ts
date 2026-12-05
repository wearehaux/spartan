import type * as PageTree from 'fumadocs-core/page-tree';

/**
 * How the docs sidebar and pager read the page tree. Components and Templates are two libraries: each is a `root: true`
 * folder in content/docs. Everything else at the top of the tree (Introduction, Installation, Theming, Foundations) is
 * shared and shows under both. Pure functions over the tree, so the server (pager) and the client (sidebar) agree.
 */
export type Library = { key: 'components' | 'templates'; title: string; url: string };
export const LIBRARIES: readonly Library[] = [
  { key: 'components', title: 'Components', url: '/docs/components' },
  { key: 'templates', title: 'Templates', url: '/docs/templates' },
];

/** The shared Getting started group, in the order the design lists it. A folder here expands to its pages when it is open. */
export const SHARED_ITEMS = [
  { label: 'Introduction', url: '/docs', icon: 'book' },
  { label: 'Installation', url: '/docs/getting-started', icon: 'install' },
  { label: 'Theming', url: '/docs/theming', icon: 'theme' },
  { label: 'Foundations', url: '/docs/foundations', icon: 'layers' },
] as const;

const isRoot = (n: PageTree.Node): n is PageTree.Folder => n.type === 'folder' && !!n.root;

/** The library a page belongs to, or null for the shared pages. The first library is the fallback for those. */
export function libraryOf(pathname: string): Library | null {
  return LIBRARIES.find(l => pathname === l.url || pathname.startsWith(`${l.url}/`)) ?? null;
}

/** The root folder of a library in the page tree. */
export const libraryFolder = (tree: PageTree.Root, library: Library) =>
  tree.children.filter(isRoot).find(f => f.children.some(c => c.type === 'page' && c.url.startsWith(library.url)));

/** A folder or page node in the shared group, by its URL. */
export const sharedNode = (tree: PageTree.Root, url: string) =>
  tree.children.find(n => (n.type === 'page' && n.url === url) || (n.type === 'folder' && !n.root && n.index?.url === url));

/** Every page of a node list in reading order: a folder gives its index, then its children. */
function flatten(nodes: PageTree.Node[]): PageTree.Item[] {
  return nodes.flatMap(n => (n.type === 'page' ? [n] : n.type === 'folder' ? [...(n.index ? [n.index] : []), ...flatten(n.children)] : []));
}

/** The pages of one library, for the sidebar count and the pager. */
export const libraryPages = (tree: PageTree.Root, library: Library) => {
  const folder = libraryFolder(tree, library);
  return folder ? flatten(folder.children) : [];
};

/** The page before and after a URL: within its library, or within the shared group for the shared pages. */
export function neighbours(tree: PageTree.Root, pathname: string): { prev: PageTree.Item | null; next: PageTree.Item | null } {
  const library = libraryOf(pathname);
  const list = library ? libraryPages(tree, library) : flatten(tree.children.filter(n => !isRoot(n)));
  const i = list.findIndex(p => p.url === pathname);
  return { prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null };
}
