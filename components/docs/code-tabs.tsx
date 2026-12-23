'use client';

import { useId, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { DynamicCodeBlock } from 'fumadocs-ui/components/dynamic-codeblock';
import { SegTabs } from './seg-tabs';

export type CodeTab = { label: string; lang: string; code: string };

/**
 * One code block with a tab for each language and a copy button, in place of separate `ts` and `html` blocks.
 * `<CodeTabs tabs={[{ label: 'HTML', lang: 'html', code: `...` }, { label: 'TypeScript', lang: 'ts', code: `...` }]} />`.
 * A single tab hides the tab control and shows only the copy button.
 */
export function CodeTabs({ tabs }: { tabs: CodeTab[] }) {
  const base = useId();
  const [value, setValue] = useState(tabs[0]?.label ?? '');
  const [copied, setCopied] = useState(false);
  const current = tabs.find(t => t.label === value) ?? tabs[0];
  if (!current) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(current.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <figure className="sp-code not-prose">
      <div className="sp-code-head">
        {tabs.length > 1 ? <SegTabs label="Language" idBase={base} tabs={tabs.map(t => ({ id: t.label, label: t.label }))} value={current.label} onChange={setValue} /> : <span />}
        <button type="button" className="sp-code-copy" onClick={copy} aria-label={copied ? 'Copied' : `Copy the ${current.label} code`} title={copied ? 'Copied' : 'Copy'}>
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
        </button>
      </div>
      <div role="tabpanel" id={`${base}-panel`} aria-labelledby={tabs.length > 1 ? `${base}-tab-${current.label}` : undefined} className="sp-code-body">
        <DynamicCodeBlock lang={current.lang} code={current.code} codeblock={{ allowCopy: false }} />
      </div>
    </figure>
  );
}
