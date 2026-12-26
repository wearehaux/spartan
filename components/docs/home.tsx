import type { ReactNode } from 'react';
import Link from 'next/link';
import components from '@iroshandezilva/spartan-components/package.json';
import tokenData from '@iroshandezilva/spartan-tokens/tokens.json';
import { HUES } from '@/lib/docs-theme';
import { figmaUrl, githubUrl, websiteUrl } from '@/lib/docs-site';
import { source } from '@/lib/source';
import { BrandColor } from './brand-color';
import { Live } from './live';
import { Logo } from './logo';

/** The parts of the docs home (content/docs/index.mdx), after the "Overview" frame in the Figma "Spartan Doc site" file. */

/** Numbers and versions the home page states, read from the packages and the pages so they cannot go stale. */
const FACTS = {
  components: () => source.getPages().filter(p => p.slugs[0] === 'components' && p.slugs.length === 2).length,
  tokens: () => tokenData.tokens.length,
  version: () => components.version,
};
export const Fact = ({ of }: { of: keyof typeof FACTS }) => FACTS[of]().toLocaleString('en-US');

export function Hero() {
  return (
    <header className="sp-hero">
      <span className="sp-hero-field" aria-hidden />
      <span className="sp-hero-helmet" aria-hidden />
      <div className="sp-hero-copy">
        <h1>Spartan</h1>
        <p>An experiment in building a whole design system, where Figma and code have to match.</p>
        {/* These go to pages, so they are links. sp-button has no link form; they read its Secondary tokens instead. */}
        <div>
          <Link href="/docs/getting-started">Get started</Link>
          <Link href="/docs/components">See components</Link>
        </div>
      </div>
      <BrandColor />
    </header>
  );
}

/** The large first paragraph of a section. */
export const Lead = ({ children }: { children: ReactNode }) => <p className="sp-lead">{children}</p>;

const LOOKS = [
  { style: 'Atlas', hue: 'Blue', scheme: 'Light', density: 'Relaxed' },
  { style: 'Selene', hue: 'Purple', scheme: 'Dark', density: 'Relaxed' },
  { style: 'Helios', hue: 'Orange', scheme: 'Dark', density: 'Compact' },
  { style: 'Ares', hue: 'Sky', scheme: 'Light', density: 'Compact' },
] as const;

/** One form in the four Styles. Each keeps its own color, scheme and density; high contrast follows the page. */
export function Looks() {
  return (
    <Live className="sp-looks">
      {LOOKS.map(({ style, hue, scheme, density }) => (
        <figure key={style}>
          <div className="sp-look" data-sp-mode-style={style} data-sp-mode-primary={hue} data-sp-mode-color-scheme={scheme} data-sp-mode-density={density}>
            <div>
              <strong>Invite a teammate</strong>
              <sp-badge tone="primary">3 left</sp-badge>
            </div>
            <p>They get an email with a link.</p>
            <sp-input type="email" placeholder="Email address" aria-label={`Email address, ${style}`} />
            <div>
              <sp-button>Send invite</sp-button>
              <sp-button variant="secondary">Cancel</sp-button>
            </div>
          </div>
          <figcaption>
            <strong>{style}</strong>
            <span>{`${hue}, ${scheme.toLowerCase()}, ${density.toLowerCase()}.`}</span>
          </figcaption>
        </figure>
      ))}
    </Live>
  );
}

export const Timeline = ({ children }: { children: ReactNode }) => <ol className="sp-timeline not-prose">{children}</ol>;

/** `date` is a day (2026-10-09) or a month (2026-09). */
export function Milestone({ date, title, children }: { date: string; title: string; children: ReactNode }) {
  const parts: Intl.DateTimeFormatOptions = date.length > 7 ? { month: 'short', day: 'numeric' } : { month: 'short', year: 'numeric' };
  return (
    <li>
      <time dateTime={date}>{new Intl.DateTimeFormat('en-US', { ...parts, timeZone: 'UTC' }).format(new Date(date))}</time>
      <div>
        <h3>{title}</h3>
        <div>{children}</div>
      </div>
    </li>
  );
}

/** A link to a section with a small sample above it. The sample is decoration, so it cannot be focused or read out. */
function LinkCard({ href, title, text, children }: { href: string; title: string; text: ReactNode; children: ReactNode }) {
  const external = href.startsWith('http');
  return (
    <Link href={href} className="sp-link-card" {...(external ? { target: '_blank', rel: 'noreferrer' } : null)}>
      <Live className="sp-link-card-preview" inert aria-hidden>
        {children}
      </Live>
      <strong>
        {title}
        {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
      </strong>
      <span>{text}</span>
    </Link>
  );
}

export function Inside() {
  return (
    <div className="sp-link-cards not-prose">
      <LinkCard href="/docs/components" title="Components" text={<><Fact of="components" /> built in code, each with its own page.</>}>
        <sp-button>Save</sp-button>
        <sp-button variant="secondary">Cancel</sp-button>
        <sp-badge tone="success">Paid</sp-badge>
      </LinkCard>
      <LinkCard href="/docs/foundations" title="Foundations" text={<><Fact of="tokens" /> variables for color, type, space and corners.</>}>
        {HUES.map(hue => (
          <span key={hue} className="sp-hue-dot" data-sp-mode-primary={hue} />
        ))}
      </LinkCard>
      <LinkCard href="/docs/theming" title="Theming" text="Five settings that change how everything looks.">
        {(['Atlas', 'Helios', 'Ares'] as const).map(style => (
          <span key={style} data-sp-mode-style={style}>
            <sp-button>Save</sp-button>
          </span>
        ))}
      </LinkCard>
      <LinkCard href={figmaUrl} title="Figma library" text="69 component pages to design with.">
        <Logo />
      </LinkCard>
    </div>
  );
}

export const Status = ({ tone, children }: { tone: 'success' | 'info' | 'neutral'; children: ReactNode }) => (
  <span className="sp-docs-badge" data-tone={tone}>
    {children}
  </span>
);

export function MadeBy() {
  return (
    <footer className="sp-made-by">
      <p>
        <strong>Made by Iroshan De Zilva</strong>
        <span>Product designer</span>
      </p>
      {[
        ['Website', websiteUrl],
        ['GitHub', githubUrl],
      ].map(([label, href]) => (
        <a key={label} className="sp-docs-button" href={href} target="_blank" rel="noreferrer">
          {label}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ))}
    </footer>
  );
}
