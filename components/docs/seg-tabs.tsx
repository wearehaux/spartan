'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

/**
 * The pill tab control used above the preview stage, in the usage code block and in the API table, after the Paper
 * frames: a control-track pill with a raised segment for the selected tab. Roles are tablist, tab and tabpanel
 * (the panel is the caller's, and points back with aria-labelledby); only the selected tab is a Tab stop, arrow keys
 * move and select, Home and End jump. The raised segment slides when a pointer picks a tab and jumps for the keyboard.
 */
export function SegTabs({
  label,
  tabs,
  value,
  onChange,
  idBase,
  size = 'sm',
}: {
  label: string;
  tabs: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
  idBase: string;
  size?: 'sm' | 'md';
}) {
  const ref = useRef<HTMLDivElement>(null);
  const pointer = useRef(false);
  const [ind, setInd] = useState<{ x: number; w: number; animate: boolean } | null>(null);
  const index = Math.max(0, tabs.findIndex(t => t.id === value));

  useEffect(() => {
    const tab = ref.current?.querySelectorAll<HTMLElement>('[role=tab]')[index];
    if (tab) setInd(prev => ({ x: tab.offsetLeft, w: tab.offsetWidth, animate: !!prev && pointer.current }));
    pointer.current = false;
  }, [index, tabs.length]);

  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    const target = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : step === undefined ? -1 : (index + step + tabs.length) % tabs.length;
    if (target < 0) return;
    e.preventDefault();
    onChange(tabs[target].id);
    ref.current?.querySelectorAll<HTMLElement>('[role=tab]')[target]?.focus();
  };

  return (
    <div role="tablist" aria-label={label} className="sp-seg" data-size={size} ref={ref} onKeyDown={onKeyDown}>
      {ind ? <span className="sp-seg-ind" data-animate={ind.animate ? '' : undefined} style={{ transform: `translateX(${ind.x}px)`, width: ind.w }} aria-hidden /> : null}
      {tabs.map(t => (
        <button
          key={t.id}
          type="button"
          role="tab"
          id={`${idBase}-tab-${t.id}`}
          aria-selected={t.id === value}
          aria-controls={`${idBase}-panel`}
          tabIndex={t.id === value ? 0 : -1}
          onPointerDown={() => (pointer.current = true)}
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
