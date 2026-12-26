'use client';

import { useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Check, Copy, FileCode2 } from 'lucide-react';
import { DynamicCodeBlock } from 'fumadocs-ui/components/dynamic-codeblock';
import { codeThemes } from '@/lib/code-theme';

const LANGUAGES: Record<string, string> = { html: 'HTML', ts: 'TypeScript', tsx: 'TSX', js: 'JavaScript', css: 'CSS', json: 'JSON', sh: 'Shell', bash: 'Shell', text: 'Text', mdx: 'MDX' };

/** Copies text and reports it for a moment. `label` stays the accessible name; the result is announced politely. */
export function CopyButton({ text, label, children, className = 'sp-icon-control' }: { text: string | (() => string); label: string; children?: ReactNode; className?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(typeof text === 'string' ? text : text());
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };
  return (
    <button type="button" className={className} onClick={copy} aria-label={children ? undefined : label} title={children ? undefined : label}>
      {children ? (copied ? 'Copied' : children) : copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      <span className="sr-only" aria-live="polite">
        {copied ? 'Copied' : ''}
      </span>
    </button>
  );
}

function CodeFrame({ title, lang, children, ...props }: { title?: string; lang?: string; children: ReactNode } & Omit<ComponentProps<'figure'>, 'title'>) {
  const ref = useRef<HTMLDivElement>(null);
  const language = lang ? (LANGUAGES[lang] ?? lang) : undefined;
  const name = title ?? (language === 'Shell' ? 'Terminal' : undefined);
  return (
    <figure {...props} dir="ltr" className="sp-codeblock not-prose shiki">
      <figcaption>
        <FileCode2 aria-hidden />
        <span>{name ?? language ?? 'Code'}</span>
        {name && language ? <small>{language}</small> : null}
        <CopyButton label={`Copy ${name ?? 'the code'}`} text={() => ref.current?.querySelector('pre')?.textContent ?? ''} />
      </figcaption>
      <div ref={ref} className="sp-codeblock-body" role="region" aria-label={name ?? 'Code'} tabIndex={0}>
        {children}
      </div>
    </figure>
  );
}

/** Fenced code in MDX. The title comes from the fence (```ts title="main.ts"); `data-lang` is set by the highlighter. */
export function CodeFence({ title, children, ...props }: ComponentProps<'pre'> & { title?: string; 'data-lang'?: string }) {
  return (
    <CodeFrame title={title} lang={props['data-lang']}>
      <pre>{children}</pre>
    </CodeFrame>
  );
}

/** The same highlighting without a frame, for code that is generated in the browser. */
export function PlainCode({ code, lang = 'html' }: { code: string; lang?: string }) {
  return (
    <div className="sp-code-plain shiki" dir="ltr">
      <DynamicCodeBlock lang={lang} code={code} options={{ themes: codeThemes, components: { pre: props => <pre tabIndex={0}>{props.children}</pre> } }} />
    </div>
  );
}
