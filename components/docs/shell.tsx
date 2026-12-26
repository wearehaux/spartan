'use client';

import { useEffect, useRef, type ComponentProps, type KeyboardEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, ChevronRight, Menu, Search } from 'lucide-react';
import type * as PageTree from 'fumadocs-core/page-tree';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { useSearchContext } from 'fumadocs-ui/contexts/search';
import { useTreeContext } from 'fumadocs-ui/contexts/tree';
import * as base from 'fumadocs-ui/components/sidebar/base';
import { inSection, navSections } from '@/lib/docs-nav';
import { SettingsMenu } from './settings-menu';

/**
 * The docs site shell, after the Figma "Spartan Doc site" file: a sidebar on the page background and one white content
 * panel with the article and "On this page". It plugs into the Fumadocs DocsLayout through slots (container, header,
 * sidebar), so Fumadocs still owns the page tree, search, theme and mobile drawer state. Search and Settings have no
 * place in the Figma frames beyond the Settings row, so search sits under the logo.
 */

function Brand() {
  return (
    <Link href="/docs" className="sp-docs-brand" aria-label="Spartan Design System, documentation home">
      <span>Spartan</span>
      <small>Design System</small>
    </Link>
  );
}

/** Narrow screens only: the drawer button, the logo and search. */
function MobileBar() {
  const { setOpenSearch, enabled } = useSearchContext();
  return (
    <header className="sp-docs-top">
      <base.SidebarTrigger className="sp-docs-icon" aria-label="Open navigation">
        <Menu aria-hidden />
      </base.SidebarTrigger>
      <Brand />
      {enabled ? (
        <button type="button" className="sp-docs-icon" aria-label="Search" onClick={() => setOpenSearch(true)}>
          <Search aria-hidden />
        </button>
      ) : null}
    </header>
  );
}

function SearchRow() {
  const { setOpenSearch, enabled, hotKey } = useSearchContext();
  if (!enabled) return null;
  return (
    <button type="button" className="sp-docs-search" onClick={() => setOpenSearch(true)}>
      <Search aria-hidden />
      <span>Search</span>
      <kbd aria-hidden>
        {hotKey.map((key, i) => (
          <span key={i}>{key.display}</span>
        ))}
      </kbd>
    </button>
  );
}

function SubLink({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  const ref = useRef<HTMLAnchorElement>(null);
  // The sidebar is its own scroll area: keep the open page in view, without ever moving the document.
  useEffect(() => {
    const el = ref.current;
    const box = el?.closest<HTMLElement>('[data-nav-scroll]');
    if (!active || !el || !box) return;
    const a = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    if (a.top < b.top) box.scrollTop -= b.top - a.top + 8;
    else if (a.bottom > b.bottom) box.scrollTop += a.bottom - b.bottom + 8;
  }, [active]);
  return (
    <Link ref={ref} href={href} className="sp-docs-nav-item" data-level="sub" data-active={active ? '' : undefined} aria-current={active ? 'page' : undefined}>
      {children}
    </Link>
  );
}

function SidebarBody() {
  const { full } = useTreeContext();
  const pathname = usePathname();
  return (
    <>
      <Brand />
      <SearchRow />
      <nav className="sp-docs-nav" aria-label="Documentation" data-nav-scroll>
        <ul>
          {navSections(full).map(section => {
            const open = inSection(section, pathname);
            const Chevron = open ? ChevronDown : ChevronRight;
            return (
              <li key={section.url}>
                <Link href={section.url} className="sp-docs-nav-item" data-active={open ? '' : undefined} aria-current={!section.pages.length && open ? 'page' : undefined}>
                  {section.icon}
                  <span>{section.label}</span>
                  {section.pages.length ? <Chevron aria-hidden /> : null}
                </Link>
                {open && section.pages.length ? (
                  <ul className="sp-docs-nav-sub">
                    {section.pages.map(page => (
                      <li key={page.url}>
                        <SubLink href={page.url} active={pathname === page.url || (page.url !== section.url && pathname.startsWith(`${page.url}/`))}>
                          {page.label}
                        </SubLink>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="sp-docs-nav-foot">
        <SettingsMenu />
      </div>
    </>
  );
}

/**
 * The drawer's keyboard behavior, which Fumadocs leaves out: focus moves in when it opens, Tab stays inside, Escape
 * closes it, and focus returns to the menu button. Fumadocs keeps the closed drawer mounted but hidden.
 */
function DrawerBody() {
  const { open, setOpen } = base.useSidebar();
  const ref = useRef<HTMLDivElement>(null);
  const controls = () => [...(ref.current?.querySelectorAll<HTMLElement>('a[href], button:not([tabindex="-1"])') ?? [])];

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    // The drawer becomes visible, and so focusable, in the frame after it opens.
    const frame = requestAnimationFrame(() => controls()[0]?.focus({ preventScroll: true }));
    return () => {
      cancelAnimationFrame(frame);
      opener?.focus({ preventScroll: true });
    };
  }, [open]);

  const onKeyDown = (e: KeyboardEvent) => {
    // The first Escape closes an open Settings panel; the next one closes the drawer.
    if (e.key === 'Escape' && !ref.current?.querySelector('[role=dialog]')) setOpen(false);
    if (e.key !== 'Tab') return;
    const all = controls();
    const from = e.shiftKey ? all[0] : all[all.length - 1];
    if (document.activeElement !== from) return;
    e.preventDefault();
    (e.shiftKey ? all[all.length - 1] : all[0])?.focus();
  };

  return (
    <div ref={ref} className="sp-docs-drawer-body" onKeyDown={onKeyDown}>
      <SidebarBody />
    </div>
  );
}

/** The desktop sidebar, and the same content in the drawer the mobile bar's menu button opens. */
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
      <base.SidebarDrawerContent className="sp-docs-drawer" role="dialog" aria-modal="true" aria-label="Navigation">
        <DrawerBody />
      </base.SidebarDrawerContent>
    </>
  );
}

function DocsContainer({ children }: ComponentProps<'div'>) {
  return (
    <>
      <MobileBar />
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
