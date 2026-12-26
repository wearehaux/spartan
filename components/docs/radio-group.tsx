'use client';

import { useRef, type KeyboardEvent, type ReactNode } from 'react';

/**
 * One radio group. Arrow keys move the selection (and focus) to the next or previous option, wrapping at the ends, and
 * only the selected option is a Tab stop, like a native radio group.
 */
export function RadioGroup<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
  children,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
  className?: string;
  children: (option: T, props: { role: 'radio'; 'aria-checked': boolean; tabIndex: number; onClick: () => void }) => ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: KeyboardEvent) => {
    const index = options.indexOf(value);
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const target = e.key === 'Home' ? 0 : e.key === 'End' ? options.length - 1 : step === undefined ? -1 : (index + step + options.length) % options.length;
    if (target < 0) return;
    e.preventDefault();
    onChange(options[target]);
    requestAnimationFrame(() => ref.current?.querySelectorAll<HTMLElement>('[role=radio]')[target]?.focus());
  };
  return (
    <div ref={ref} role="radiogroup" aria-label={label} className={className} onKeyDown={move}>
      {options.map(o => children(o, { role: 'radio', 'aria-checked': value === o, tabIndex: value === o ? 0 : -1, onClick: () => onChange(o) }))}
    </div>
  );
}
