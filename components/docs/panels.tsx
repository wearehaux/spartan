import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';
import { Accessibility, ArrowRight, ArrowUp, ArrowDown, Activity, Volume2 } from 'lucide-react';

/**
 * The Accessibility and Motion cards, two side-by-side panels after the Paper frame. Server components: they only lay
 * out what the page passes in, so a page can adopt them without one-off markup.
 *
 * ```mdx
 * <Panels>
 *   <Panel icon="accessibility" tag="WCAG 2.2 AA">
 *     ## Accessibility
 *     <KeysRule keys={[['Tab'], ['←', '→']]}>**One Tab stop** for the period switch. Arrow keys move and check.</KeysRule>
 *   </Panel>
 *   <Panel icon="motion" tag="Motion tokens">
 *     ## Motion
 *     <MotionTrack label="Period switch, pointer" value="400 ms · standard" from={0} to={400} />
 *     <MotionAxis />
 *   </Panel>
 * </Panels>
 * ```
 *
 * The Markdown heading inside a panel becomes the panel's title, so it stays in the page's table of contents.
 */

export function Panels({ children }: { children: ReactNode }) {
  return <div className="sp-panels not-prose">{children}</div>;
}

const ICONS = { accessibility: Accessibility, motion: Activity } as const;

/** The first heading element among the children (the Markdown `##` line), with the rest. */
function splitHeading(children: ReactNode) {
  const list = Children.toArray(children);
  const i = list.findIndex(c => isValidElement(c) && /* a Markdown heading arrives with an id */ typeof (c as ReactElement<{ id?: string }>).props.id === 'string');
  if (i < 0) return { heading: null, rest: list };
  return { heading: list[i] as ReactElement<{ id?: string; children?: ReactNode }>, rest: list.filter((_, j) => j !== i) };
}

export function Panel({ icon, tag, title, children }: { icon: keyof typeof ICONS; tag?: string; title?: string; children: ReactNode }) {
  const Icon = ICONS[icon];
  const { heading, rest } = splitHeading(children);
  return (
    <section className="sp-panel" data-kind={icon} aria-labelledby={heading?.props.id}>
      <header className="sp-panel-head">
        <span className="sp-panel-icon">
          <Icon aria-hidden />
        </span>
        {heading ? <h2 id={heading.props.id}>{heading.props.children}</h2> : <h2>{title}</h2>}
        {tag ? <span className="sp-panel-tag">{tag}</span> : null}
      </header>
      <div className="sp-panel-body">{rest}</div>
    </section>
  );
}

/** One accessibility rule: a small visual, then the rule in a sentence. Write the lead words in bold. */
function Rule({ visual, children }: { visual: ReactNode; children: ReactNode }) {
  return (
    <div className="sp-rule">
      {visual}
      <p>{children}</p>
    </div>
  );
}

/** Keys to press. Each inner array is one step; steps read "Tab then ← →". */
export function KeysRule({ keys, children }: { keys: string[][]; children: ReactNode }) {
  return (
    <Rule
      visual={
        <div className="sp-keys" aria-hidden>
          {keys.map((group, gi) => (
            <span key={gi} className="sp-keys-group">
              {gi > 0 ? <span className="sp-keys-then">then</span> : null}
              {group.map(k => (
                <kbd key={k}>{k}</kbd>
              ))}
            </span>
          ))}
        </div>
      }
    >
      {children}
    </Rule>
  );
}

/** What a screen reader says, as a chip. */
export function SpeechRule({ speech, children }: { speech: string; children: ReactNode }) {
  return (
    <Rule
      visual={
        <span className="sp-speech" aria-hidden>
          <Volume2 />
          <code>{speech}</code>
        </span>
      }
    >
      {children}
    </Rule>
  );
}

/** A delta badge and the words that carry its meaning. */
export function DeltaRule({ value, tone = 'success', direction = 'up', spoken, children }: { value: string; tone?: 'success' | 'danger'; direction?: 'up' | 'down'; spoken: string; children: ReactNode }) {
  const Arrow = direction === 'up' ? ArrowUp : ArrowDown;
  return (
    <Rule
      visual={
        <div className="sp-delta-rule" aria-hidden>
          <span className="sp-delta" data-tone={tone}>
            <Arrow />
            {value}
          </span>
          <ArrowRight className="sp-delta-arrow" />
          <em>{spoken}</em>
        </div>
      }
    >
      {children}
    </Rule>
  );
}

/** The axis in milliseconds. Every track on a card is drawn on 0 to AXIS_MS. */
export const AXIS_MS = 600;
const pct = (ms: number) => `${(ms / AXIS_MS) * 100}%`;

type TrackKind = 'bar' | 'instant' | 'stagger' | 'fade';

/**
 * One timing track. `bar` is a duration from `from` to `to`; `instant` is a dot at `from`; `stagger` draws `count` bars
 * each `step` ms after the last (the entrance, card by card); `fade` is the reduced-motion fade.
 */
export function MotionTrack({ label, value, kind = 'bar', from = 0, to = 0, step = 60, count = 4 }: { label: string; value: string; kind?: TrackKind; from?: number; to?: number; step?: number; count?: number }) {
  const bar = (key: string | number, start: number, end: number, extra?: Record<string, string | number>) => (
    <span key={key} className="sp-track-slot" data-kind={kind}>
      <span className="sp-track-fill" style={{ marginInlineStart: pct(start), width: pct(end - start), ...extra }} />
    </span>
  );
  return (
    <div className="sp-track">
      <div className="sp-track-head">
        <span>{label}</span>
        <code>{value}</code>
      </div>
      {kind === 'stagger' ? (
        <div className="sp-track-stack">{Array.from({ length: count }, (_, i) => bar(i, from + i * step, to + i * step, { opacity: [1, 0.8, 0.6, 0.45][i] ?? 0.4 }))}</div>
      ) : kind === 'instant' ? (
        <span className="sp-track-slot" data-kind="instant">
          <span className="sp-track-dot" style={{ marginInlineStart: pct(from) }} />
        </span>
      ) : (
        bar('t', from, to)
      )}
    </div>
  );
}

export function MotionAxis({ ticks = [0, 300, 600] }: { ticks?: number[] }) {
  return (
    <div className="sp-axis" aria-hidden>
      {ticks.map(t => (
        <span key={t}>{t === 0 ? '0' : `${t} ms`}</span>
      ))}
    </div>
  );
}
