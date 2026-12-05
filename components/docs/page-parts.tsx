import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight, Figma } from 'lucide-react';

/** The page header: the section as an eyebrow, the title with a Figma component link at the right, then the description. */
export function PageHeader({ eyebrow, title, description, figma }: { eyebrow?: string; title: string; description?: string; figma?: string }) {
  return (
    <header className="sp-page-head">
      {eyebrow ? <p className="sp-page-eyebrow">{eyebrow}</p> : null}
      <div className="sp-page-title-row">
        <h1>{title}</h1>
        {figma ? (
          <a className="sp-figma-link" href={figma} target="_blank" rel="noreferrer">
            <Figma aria-hidden />
            Figma component
            <ArrowUpRight aria-hidden />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : null}
      </div>
      {description ? <p className="sp-page-desc">{description}</p> : null}
    </header>
  );
}

type Neighbour = { name: React.ReactNode; url: string } | null;

/** Previous and Next cards at the bottom of the page. An empty side keeps its space so the other card stays on its side. */
export function Pager({ prev, next }: { prev: Neighbour; next: Neighbour }) {
  return (
    <nav className="sp-pager" aria-label="Pager">
      {prev ? (
        <Link href={prev.url} rel="prev" className="sp-pager-card">
          <span className="sp-pager-dir">
            <ArrowLeft aria-hidden />
            Previous
          </span>
          <span className="sp-pager-name">{prev.name}</span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link href={next.url} rel="next" className="sp-pager-card" data-side="next">
          <span className="sp-pager-dir">
            Next
            <ArrowRight aria-hidden />
          </span>
          <span className="sp-pager-name">{next.name}</span>
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
