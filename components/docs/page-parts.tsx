import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { NavPage } from '@/lib/docs-nav';
import { issuesUrl } from '@/lib/docs-site';

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/** The page header: the title, then the Figma link, status and date at the right, then the intro. Each fact is optional. */
export function PageHeader({ title, description, figma, status, updated }: { title: string; description?: string; figma?: string; status?: string; updated?: Date }) {
  return (
    <header className="sp-page-head">
      <div className="sp-page-title-row">
        <h1>{title}</h1>
        {figma || status || updated ? (
          <div className="sp-page-meta">
            {figma ? (
              <a className="sp-docs-button" href={figma} target="_blank" rel="noreferrer">
                Open in Figma
                <ArrowUpRight aria-hidden />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : null}
            {status ? (
              <span className="sp-docs-badge" data-status={status}>
                {status}
              </span>
            ) : null}
            {updated ? (
              <span>
                Last updated <time dateTime={updated.toISOString().slice(0, 10)}>{dateFormat.format(updated)}</time>
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
      {description ? <p className="sp-page-desc">{description}</p> : null}
    </header>
  );
}

/** The site is static, so an answer opens a GitHub issue that already names the page. Nothing is sent until it is posted. */
export function Feedback({ title, url }: { title: string; url: string }) {
  const issue = (answer: 'Yes' | 'No') =>
    `${issuesUrl}?${new URLSearchParams({ title: `Docs feedback: ${title}`, body: `Page: ${url}\nWas this page helpful? ${answer}\n\nWhat ${answer === 'Yes' ? 'helped' : 'was missing or wrong'}:\n` })}`;
  return (
    <section className="sp-feedback" aria-labelledby="feedback">
      <div>
        <h2 id="feedback">Was this page helpful?</h2>
        {(['Yes', 'No'] as const).map(answer => (
          <a key={answer} className="sp-docs-button" href={issue(answer)} target="_blank" rel="noreferrer">
            {answer}
            <span className="sr-only">, opens GitHub in a new tab</span>
          </a>
        ))}
      </div>
      <p>Your answer opens a GitHub issue, where you can add details.</p>
    </section>
  );
}

/** Previous and Next cards at the bottom of the page. An empty side keeps its space so the other card stays on its side. */
export function Pager({ prev, next }: { prev: NavPage | null; next: NavPage | null }) {
  return (
    <nav className="sp-pager" aria-label="Pager">
      {prev ? (
        <Link href={prev.url} rel="prev" className="sp-pager-card">
          <span>Previous</span>
          <strong>{prev.label}</strong>
        </Link>
      ) : null}
      {next ? (
        <Link href={next.url} rel="next" className="sp-pager-card" data-side="next">
          <span>Next</span>
          <strong>{next.label}</strong>
        </Link>
      ) : null}
    </nav>
  );
}
