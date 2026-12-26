'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

export type PageTab = { label: string; url: string; ids: string[] };

/**
 * The tabs of a page that is split over several routes, such as Examples, Code, Guidelines and Changelog. They are
 * links, so each tab has its own address, search results and history. A link to a section that moved to another tab
 * (`/docs/components/button#properties`) is sent there.
 */
export function PageTabs({ tabs, moved }: { tabs: PageTab[]; /** Old section ids and the section that replaced each. */ moved?: Record<string, string> }) {
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    const asked = decodeURIComponent(location.hash.slice(1));
    const id = moved?.[asked] ?? asked;
    if (!id || document.getElementById(id)) return;
    const target = tabs.find(t => t.ids.includes(id));
    if (target) router.replace(`${target.url}#${id}`);
  }, [tabs, moved, router]);
  return (
    <nav className="sp-page-tabs" aria-label="Page sections">
      {tabs.map(t => (
        <Link key={t.url} href={t.url} scroll={false} aria-current={pathname === t.url ? 'page' : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
