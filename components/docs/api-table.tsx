'use client';

import { useId, useState, type ReactNode } from 'react';
import { SegTabs } from './seg-tabs';

type Property = { name: string; /** The attribute name, or `reflected`. A small second line under the name. */ note?: string; default?: string; purpose: string };
type Event = { name: string; detail?: string; purpose: string };
type Slot = { name: string; purpose: string };
type Part = string | { name: string; purpose?: string };

const clean = (s: string) => s.replace(/`/g, '');

/**
 * The API reference as one table with Properties, Events, Slots and Parts tabs, in place of separate Markdown tables.
 * A tab with no rows is left out. Children (Markdown) render under the table for notes such as the shape of a data object.
 *
 * `<ApiTable properties={[{ name: 'period', note: 'reflected', default: 'first period', purpose: '...' }]} events={[...]} slots={[...]} parts={['base', ...]} />`
 */
export function ApiTable({ properties, events, slots, parts, children }: { properties?: Property[]; events?: Event[]; slots?: Slot[]; parts?: Part[]; children?: ReactNode }) {
  const base = useId();
  const tabs = [
    properties?.length ? { id: 'properties', label: 'Properties' } : null,
    events?.length ? { id: 'events', label: 'Events' } : null,
    slots?.length ? { id: 'slots', label: 'Slots' } : null,
    parts?.length ? { id: 'parts', label: 'Parts' } : null,
  ].filter((t): t is { id: string; label: string } => !!t);
  const [value, setValue] = useState(tabs[0]?.id ?? '');
  if (tabs.length === 0) return null;
  const active = tabs.some(t => t.id === value) ? value : tabs[0].id;

  const name = (n: string, note?: string) => (
    <span className="sp-api-name">
      <code>{n}</code>
      {note ? <small>{note}</small> : null}
    </span>
  );
  const mono = (s?: string) => (s ? <code className="sp-api-mono">{clean(s)}</code> : <span aria-label="none" />);

  const table: { head: string[]; rows: { key: string; cells: ReactNode[] }[] } =
    active === 'properties'
      ? { head: ['Property', 'Default', 'Purpose'], rows: properties!.map(p => ({ key: p.name, cells: [name(p.name, p.note), mono(p.default), p.purpose] })) }
      : active === 'events'
        ? { head: ['Event', 'Detail', 'When'], rows: events!.map(e => ({ key: e.name, cells: [name(e.name), mono(e.detail), e.purpose] })) }
        : active === 'slots'
          ? { head: ['Slot', 'Purpose'], rows: slots!.map(s => ({ key: s.name, cells: [name(s.name), s.purpose] })) }
          : {
              head: ['Part', 'Targets'],
              rows: parts!.map(p => {
                const part = typeof p === 'string' ? { name: p } : p;
                return { key: part.name, cells: [name(part.name), part.purpose ?? <code className="sp-api-mono">::part({part.name})</code>] };
              }),
            };

  return (
    <div className="sp-api not-prose">
      <div className="sp-api-bar">
        <SegTabs label="API" idBase={base} tabs={tabs} value={active} onChange={setValue} />
      </div>
      <div role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-tab-${active}`} className="sp-api-frame" tabIndex={0}>
        <div role="table" aria-label={tabs.find(t => t.id === active)!.label} className="sp-api-table" data-cols={table.head.length} data-kind={active}>
          <div role="rowgroup" className="sp-api-head">
            <div role="row">
              {table.head.map(h => (
                <div key={h} role="columnheader">
                  {h}
                </div>
              ))}
            </div>
          </div>
          <div role="rowgroup" className="sp-api-body">
            {table.rows.map(r => (
              <div key={r.key} role="row">
                {r.cells.map((c, i) => (
                  <div key={i} role="cell">
                    {c}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      {children ? <div className="sp-api-notes prose">{children}</div> : null}
    </div>
  );
}
