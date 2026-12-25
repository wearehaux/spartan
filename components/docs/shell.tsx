'use client';

import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BookOpen, Component, Download, Github, Layers, LayoutTemplate, Menu, Palette, Search } from 'lucide-react';
import type * as PageTree from 'fumadocs-core/page-tree';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { useSearchContext } from 'fumadocs-ui/contexts/search';
import { useTreeContext } from 'fumadocs-ui/contexts/tree';
import * as base from 'fumadocs-ui/components/sidebar/base';
import { LIBRARIES, SHARED_ITEMS, libraryOf, libraryPages, sharedNode, type Library } from '@/lib/docs-nav';
import { docsVersion, githubUrl } from '@/lib/docs-site';
import { ThemeMenu } from './theme-menu';
import { Wordmark } from './wordmark';

/**
 * The docs site shell, after the Paper "Docs / Templates / Stat Cards" frame: a 60px top bar, a sidebar with the
 * Components / Templates library switch, and the page with its table of contents. It plugs into the Fumadocs DocsLayout
 * through slots (container, header, sidebar), so Fumadocs still owns the page tree, search, theme and mobile drawer state.
 */

const SHARED_ICONS = { book: BookOpen, install: Download, theme: Palette, layers: Layers } as const;
const LIBRARY_ICONS = { components: Component, templates: LayoutTemplate } as const;

function TopBar() {
  const { setOpenSearch, enabled } = useSearchContext();
  return (
    <header className="sp-docs-top">
      <div className="sp-docs-top-left">
        <base.SidebarTrigger className="sp-docs-icon sp-docs-menu" aria-label="Open navigation">
          <Menu aria-hidden />
        </base.SidebarTrigger>
        <Link href="/docs" className="sp-docs-brand" aria-label="Spartan, documentation home">
          <Wordmark />
        </Link>
        <span className="sp-docs-version">{docsVersion}</span>
      </div>
      <div className="sp-docs-top-right">
        {enabled ? (
          <button type="button" className="sp-docs-icon sp-docs-search" aria-label="Search" title="Search (Cmd K)" onClick={() => setOpenSearch(true)}>
            <Search aria-hidden />
          </button>
        ) : null}
        <a className="sp-docs-icon" href={githubUrl} target="_blank" rel="noreferrer" aria-label="GitHub repository">
          <Github aria-hidden />
        </a>
        <ThemeMenu />
      </div>
    </header>
  );
}

/** Components or Templates. A radio group that opens the library's overview; arrow keys move and select. */
function LibrarySwitch({ library }: { library: Library }) {
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  const choose = (next: Library) => {
    if (next.key !== library.key) router.push(next.url);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    const i = (LIBRARIES.findIndex(l => l.key === library.key) + step + LIBRARIES.length) % LIBRARIES.length;
    choose(LIBRARIES[i]);
    requestAnimationFrame(() => ref.current?.querySelectorAll<HTMLElement>('[role=radio]')[i]?.focus());
  };
  return (
    <div ref={ref} role="radiogroup" aria-label="Library" className="sp-docs-switch" onKeyDown={onKeyDown}>
      {LIBRARIES.map(l => {
        const Icon = LIBRARY_ICONS[l.key];
        const checked = l.key === library.key;
        return (
          <button key={l.key} type="button" role="radio" aria-checked={checked} tabIndex={checked ? 0 : -1} onClick={() => choose(l)}>
            <Icon aria-hidden />
            {l.title}
          </button>
        );
      })}
    </div>
  );
}

function NavLink({ href, active, icon, children }: { href: string; active: boolean; icon?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLAnchorElement>(null);
  // The sidebar is its own scroll area: keep the open page in view.
  useEffect(() => {
    const el = ref.current;
    if (!active || !el) return;
    // Scroll only the sidebar, never the page: scrollIntoView would also move the document when the drawer is off screen.
    let box = el.parentElement;
    while (box && box.scrollHeight <= box.clientHeight + 1) box = box.parentElement;
    if (!box || box === document.body || box === document.documentElement) return;
    const a = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    if (a.top < b.top) box.scrollTop -= b.top - a.top + 8;
    else if (a.bottom > b.bottom) box.scrollTop += a.bottom - b.bottom + 8;
  }, [active]);
  return (
    <Link ref={ref} href={href} className="sp-docs-nav-item" aria-current={active ? 'page' : undefined} data-active={active ? '' : undefined}>
      {icon}
      <span>{children}</span>
      {active ? <i className="sp-docs-dot" aria-hidden /> : null}
    </Link>
  );
}

function Heading({ children, count }: { children: ReactNode; count?: number }) {
  return (
    <div className="sp-docs-nav-heading">
      <span>{children}</span>
      {count === undefined ? null : <span className="sp-docs-nav-count">{count}</span>}
    </div>
  );
}

function SidebarBody() {
  const { full } = useTreeContext();
  const pathname = usePathname();
  // A shared page (Introduction, Theming) opens under Components until a library is picked.
  const library = libraryOf(pathname) ?? LIBRARIES[0];
  const pages = libraryPages(full, library);
  return (
    <nav className="sp-docs-nav" aria-label="Documentation">
      <LibrarySwitch library={library} />
      <div className="sp-docs-nav-group">
        <Heading>Getting started</Heading>
        {SHARED_ITEMS.map(item => {
          const Icon = SHARED_ICONS[item.icon];
          const node = sharedNode(full, item.url);
          const inside = item.url !== '/docs' && (pathname === item.url || pathname.startsWith(`${item.url}/`));
          const children = node?.type === 'folder' ? node.children.filter((c): c is PageTree.Item => c.type === 'page') : [];
          return (
            <div key={item.url}>
              <NavLink href={item.url} active={pathname === item.url} icon={<Icon aria-hidden />}>
                {item.label}
              </NavLink>
              {inside && children.length ? (
                <div className="sp-docs-nav-sub">
                  {children.map(c => (
                    <NavLink key={c.url} href={c.url} active={pathname === c.url}>
                      {c.name}
                    </NavLink>
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      <div className="sp-docs-nav-group">
        <Heading count={pages.filter(p => p.url !== library.url).length}>{library.title}</Heading>
        {pages.map(p => (
          <NavLink key={p.url} href={p.url} active={pathname === p.url}>
            {p.url === library.url ? 'Overview' : p.name}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

/** The desktop sidebar, and the same content in the drawer the top bar's menu button opens on a narrow screen. */
function DocsSidebar(_: ComponentProps<'aside'>) {
  return (
    <>
      <base.SidebarContent>
        {({ ref }) => (
          <aside id="nd-sidebar" ref={ref} className="sp-docs-sidebar">
            <SidebarBody />
          </aside>
        )}
      </base.SidebarContent>
      <base.SidebarDrawerOverlay className="sp-docs-overlay" />
      <base.SidebarDrawerContent className="sp-docs-drawer">
        <SidebarBody />
      </base.SidebarDrawerContent>
    </>
  );
}

function DocsContainer({ children }: ComponentProps<'div'>) {
  return (
    <>
      <TopBar />
      <div id="nd-docs-layout" className="sp-docs-layout">
        {children}
      </div>
    </>
  );
}

const slots = {
  container: DocsContainer,
  header: () => null,
  sidebar: { provider: base.SidebarProvider, root: DocsSidebar, trigger: base.SidebarTrigger, useSidebar: base.useSidebar },
};

export function DocsShell({ tree, children }: { tree: PageTree.Root; children: ReactNode }) {
  return (
    <DocsLayout tree={tree} slots={slots} tabs={false} sidebar={{ defaultOpenLevel: 1, collapsible: false }} searchToggle={{ enabled: true }}>
      {children}
    </DocsLayout>
  );
}
