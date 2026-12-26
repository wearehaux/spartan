import type { ComponentProps, ReactNode } from 'react';
import { CircleCheck, CircleX } from 'lucide-react';
import library from '@iroshandezilva/spartan-components/package.json';
import { STYLES } from '@/lib/docs-theme';
import { Live } from './live';

/** A tinted note. `info` explains, `warn` needs attention, `error` stops something, `success` confirms. */
export function Callout({ type = 'info', title, children }: { type?: 'info' | 'warn' | 'error' | 'success'; title?: ReactNode; children?: ReactNode }) {
  return (
    <aside className="sp-callout" data-type={type}>
      {title ? <p className="sp-callout-title">{title}</p> : null}
      <div>{children}</div>
    </aside>
  );
}

/** The element, package and version of a component. The package facts are read from the installed package. */
export function PackageFacts({ tag }: { tag: string }) {
  const facts = { Tag: tag, Package: library.name, Version: library.version };
  return (
    <dl className="sp-facts not-prose">
      {Object.entries(facts).map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

type ApiRow = { name: string; text: ReactNode; /** The type, or what kind of thing it is, on a second line. */ type?: string; value?: string };

/** An API reference table: the name in code, a description with its type below, and an optional last column. */
export function ApiRows({ head, rows, label }: { head: string[]; rows: ApiRow[]; label: string }) {
  return (
    <div className="sp-table not-prose" role="region" aria-label={label} tabIndex={0}>
      <table data-kind="api" data-names={rows.some(r => r.name.length > 18) ? 'long' : undefined}>
        <thead>
          <tr>
            {head.map(h => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.name}>
              <th scope="row">
                <code>{row.name}</code>
              </th>
              <td>
                {row.text}
                {row.type ? <code>{row.type}</code> : null}
              </td>
              {head.length > 2 ? (
                <td>
                  <code>{row.value}</code>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A table whose cells hold live components. `rows` are arrays of cells; `divider` starts a second header row. */
export function LiveTable({ head, rows, label, widths, tones, headless }: { head: string[]; rows: (ReactNode[] | { divider: string[] })[]; label: string; widths?: string[]; /** A color per header cell, for a write and avoid pair. */ tones?: ('success' | 'danger' | undefined)[]; /** Keeps the header for screen readers only. */ headless?: boolean }) {
  return (
    <Live className="sp-table" role="region" aria-label={label} tabIndex={0}>
      <table>
        {widths ? (
          <colgroup>
            {widths.map((w, i) => (
              <col key={i} style={{ width: w }} />
            ))}
          </colgroup>
        ) : null}
        <thead className={headless ? 'sr-only' : undefined}>
          <tr>
            {head.map((h, i) => (
              <th key={h} scope="col" data-tone={tones?.[i]}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) =>
            Array.isArray(row) ? (
              <tr key={i}>
                {row.map((cell, j) => (
                  <td key={j}>{cell}</td>
                ))}
              </tr>
            ) : (
              <tr key={i} className="sp-table-divider">
                {row.divider.map(h => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            ),
          )}
        </tbody>
      </table>
    </Live>
  );
}

/** A Markdown table: it scrolls inside its frame instead of widening the page. */
export function Table(props: ComponentProps<'table'>) {
  return (
    <div className="sp-table" role="region" aria-label="Table" tabIndex={0}>
      <table {...props} />
    </div>
  );
}

/** Live components on a plain stage, for a sample whose code follows it. */
export const Frame = ({ children }: { children: ReactNode }) => <Live className="sp-frame">{children}</Live>;

/** The same sample in each Style. */
export function StyleTiles({ children }: { children: ReactNode }) {
  return (
    <Live className="sp-tiles">
      {STYLES.map(style => (
        <div key={style} data-sp-mode-style={style}>
          {children}
          <span>{style}</span>
        </div>
      ))}
    </Live>
  );
}

/** A list of short facts without bullets. */
export const Notes = ({ children }: { children: ReactNode }) => <div className="sp-notes">{children}</div>;

/** Two examples side by side at the same height: `<Guidance><Do note="...">...</Do><Dont note="...">...</Dont></Guidance>`. */
export function Guidance({ children }: { children: ReactNode }) {
  return <div className="sp-guidance not-prose">{children}</div>;
}

function Side({ kind, note, children }: { kind: 'do' | 'dont'; note: string; children: ReactNode }) {
  const Icon = kind === 'do' ? CircleCheck : CircleX;
  return (
    <figure className="sp-side" data-kind={kind}>
      <Live className="sp-side-stage">{children}</Live>
      <figcaption>
        <Icon aria-hidden />
        <div>
          <strong>{kind === 'do' ? 'Do' : "Don't"}</strong>
          <p>{note}</p>
        </div>
      </figcaption>
    </figure>
  );
}
export const Do = (props: { note: string; children: ReactNode }) => <Side kind="do" {...props} />;
export const Dont = (props: { note: string; children: ReactNode }) => <Side kind="dont" {...props} />;

/** A neutral pair with a plain caption, for two equal options. */
export function Sample({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <figure className="sp-sample">
      <Live className="sp-side-stage">{children}</Live>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/** Numbered markers over a live component, then what each one is. `x` and `y` are percent positions on the component. */
export function Anatomy({ children, parts }: { children: ReactNode; parts: { name: string; text: string; x: number; y: number; from: 'top' | 'bottom' | 'left' }[] }) {
  return (
    <div className="sp-anatomy not-prose">
      <Live className="sp-anatomy-stage">
        <div className="sp-anatomy-target">
          <div className="sp-anatomy-zoom">{children}</div>
          {parts.map((p, i) => (
            <span key={p.name} className="sp-anatomy-mark" data-from={p.from} style={{ left: `${p.x}%`, top: `${p.y}%` }} aria-hidden>
              <b>{i + 1}</b>
            </span>
          ))}
        </div>
      </Live>
      <ol>
        {parts.map(p => (
          <li key={p.name}>
            <strong>{p.name}</strong>
            <span>{p.text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
