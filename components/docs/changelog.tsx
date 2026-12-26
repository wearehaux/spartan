'use client';

import { createContext, use, useState, type ReactNode } from 'react';
import { githubUrl } from '@/lib/docs-site';

const AREAS = ['All', 'Code', 'Figma', 'Docs'] as const;
type Area = (typeof AREAS)[number];
const Filter = createContext<Area>('All');

/** A component changelog with an area filter. A date or month with nothing left to show is hidden (see docs-shell.css). */
export function Changelog({ children }: { children: ReactNode }) {
  const [area, setArea] = useState<Area>('All');
  return (
    <div className="sp-log">
      <div className="sp-choice not-prose" role="group" aria-label="Show changes in">
        {AREAS.map(a => (
          <button key={a} type="button" aria-pressed={a === area} onClick={() => setArea(a)}>
            {a}
          </button>
        ))}
      </div>
      <Filter value={area}>{children}</Filter>
    </div>
  );
}

export const LogMonth = ({ children }: { children: ReactNode }) => <section className="sp-log-month">{children}</section>;

export function LogEntry({ date, title, children }: { /** ISO day. */ date: string; title: string; children: ReactNode }) {
  const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(date));
  return (
    <article className="sp-log-entry not-prose">
      <time dateTime={date}>{day}</time>
      <div>
        <h3>{title}</h3>
        <ul>{children}</ul>
      </div>
    </article>
  );
}

/** One change. `source` is a pull request (`#36`, linked) or a decision ID (`FIG-012`). */
export function Change({ type, area, source, children }: { type: 'Added' | 'Changed' | 'Fixed' | 'Breaking'; area: Exclude<Area, 'All'>; source: string; children: ReactNode }) {
  const filter = use(Filter);
  if (filter !== 'All' && filter !== area) return null;
  return (
    <li className="sp-change">
      <span className="sp-change-type" data-type={type}>
        {type}
      </span>
      <div>
        {children}
        <small>
          {area}, {source.startsWith('#') ? <a href={`${githubUrl}/pull/${source.slice(1)}`}>{source}</a> : source}
        </small>
      </div>
    </li>
  );
}
