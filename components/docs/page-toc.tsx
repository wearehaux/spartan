'use client';

import { useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { useActiveAnchor, useTOCItems } from 'fumadocs-ui/components/toc';

/** The links of the open page. The first section stays active until the reader scrolls past the next heading. */
function TocLinks({ onSelect }: { onSelect?: () => void }) {
  const items = useTOCItems();
  const anchor = useActiveAnchor();
  const active = Math.max(0, items.findIndex(i => i.url.slice(1) === anchor));
  return (
    <ul>
      {items.map((item, i) => (
        <li key={item.url}>
          <a href={item.url} data-active={i === active ? '' : undefined} data-depth={item.depth} aria-current={i === active ? 'location' : undefined} onClick={onSelect}>
            {item.title}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** "On this page" beside the article, on wide screens. */
export function PageToc() {
  if (useTOCItems().length === 0) return null;
  return (
    <nav className="sp-docs-toc" aria-labelledby="sp-toc-title">
      <p id="sp-toc-title">On this page</p>
      <TocLinks />
    </nav>
  );
}

/** The same links as a disclosure under the page header, where there is no room for the side column. */
export function PageTocMenu() {
  const ref = useRef<HTMLDetailsElement>(null);
  if (useTOCItems().length === 0) return null;
  return (
    <details ref={ref} className="sp-docs-toc-menu">
      <summary>
        On this page
        <ChevronDown aria-hidden />
      </summary>
      <nav aria-label="On this page">
        <TocLinks onSelect={() => ref.current?.removeAttribute('open')} />
      </nav>
    </details>
  );
}
