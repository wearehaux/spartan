'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useActiveAnchor, useTOCItems } from 'fumadocs-ui/components/toc';
import { issuesUrl } from '@/lib/docs-site';

/**
 * "On this page", after the Paper "Spec / TOC rail states". A thin rail runs down the left edge. At the active section
 * it bends into a soft chevron in the primary color and the label shifts 5px. Hovering another item with a pointer gives
 * a smaller gray bend and a 2px shift. When the active section changes, a straight segment slides along the rail and the
 * bend re-forms at the target (a spring, about 400 ms). Reduced motion jumps with no travel.
 */

const BEND = { active: 5, hover: 2.5 } as const;
const TRAVEL_MS = 400;
// The bend spans 24px of rail around the item's vertical center: the same curve as the Paper spec, scaled by `depth`.
const bendPath = (cy: number, depth: number) => `M1 ${cy - 12} C1 ${cy - 6} ${1 + depth} ${cy - 4} ${1 + depth} ${cy} C${1 + depth} ${cy + 4} 1 ${cy + 6} 1 ${cy + 12}`;
const flatPath = (cy: number) => `M1 ${cy - 12} C1 ${cy - 6} 1 ${cy - 4} 1 ${cy} C1 ${cy + 4} 1 ${cy + 6} 1 ${cy + 12}`;

export function RailToc() {
  const items = useTOCItems();
  const anchor = useActiveAnchor();
  const listRef = useRef<HTMLDivElement>(null);
  const [centers, setCenters] = useState<number[]>([]);
  const [height, setHeight] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const [travelling, setTravelling] = useState(false);

  // The first section stays active until the reader scrolls past the next heading.
  const activeIndex = Math.max(0, items.findIndex(i => i.url.slice(1) === anchor));
  const previous = useRef(activeIndex);

  // Measure each item, so the rail follows the real row heights (a long title can wrap).
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const rows = [...list.querySelectorAll<HTMLElement>('[data-toc-item]')];
      setCenters(rows.map(r => r.offsetTop + r.offsetHeight / 2));
      setHeight(list.offsetHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => ro.disconnect();
  }, [items]);

  // A change of section runs the travel: the bend flattens, slides, then re-forms at the target.
  useEffect(() => {
    if (previous.current === activeIndex) return;
    previous.current = activeIndex;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setTravelling(true);
    const t = setTimeout(() => setTravelling(false), TRAVEL_MS);
    return () => clearTimeout(t);
  }, [activeIndex]);

  if (items.length === 0) return <div className="sp-docs-toc" aria-hidden />;
  const cy = centers[activeIndex] ?? 14;
  const hovered = hover !== null && hover !== activeIndex ? centers[hover] : undefined;

  return (
    <aside className="sp-docs-toc" aria-labelledby="sp-toc-title">
      <p id="sp-toc-title" className="sp-docs-toc-title">
        On this page
      </p>
      <nav className="sp-docs-toc-list" ref={listRef} aria-label="On this page">
        <svg className="sp-docs-toc-rail" width="10" height={height || 1} viewBox={`0 0 10 ${height || 1}`} aria-hidden>
          <path className="sp-docs-toc-line" d={`M1 0 V${height}`} />
          {hovered === undefined ? null : <path className="sp-docs-toc-bend" data-kind="hover" d={bendPath(0, BEND.hover)} style={{ transform: `translateY(${hovered}px)` }} />}
          <path className="sp-docs-toc-bend" data-kind="active" data-travel={travelling ? '' : undefined} d={travelling ? flatPath(0) : bendPath(0, BEND.active)} style={{ transform: `translateY(${cy}px)` }} />
        </svg>
        {items.map((item, i) => (
          <a
            key={item.url}
            href={item.url}
            data-toc-item
            data-active={i === activeIndex ? '' : undefined}
            data-depth={item.depth}
            aria-current={i === activeIndex ? 'location' : undefined}
            onPointerEnter={e => e.pointerType === 'mouse' && setHover(i)}
            onPointerLeave={() => setHover(null)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
          >
            {item.title}
          </a>
        ))}
      </nav>
      <div className="sp-docs-toc-foot">
        <a href={issuesUrl} target="_blank" rel="noreferrer">
          Report an issue
        </a>
      </div>
    </aside>
  );
}
