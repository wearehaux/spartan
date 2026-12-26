'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { BookOpen, ChevronDown, MousePointer2, RotateCcw, Square } from 'lucide-react';
import examples from '@/lib/examples.generated.json';
import type { DemoStep } from '@/lib/preview-demo';
import { autoDemo, BEAT, playDemo, type DemoRun } from './preview-demo-runner';
import { storybookUrl } from './storybook-embed';
import { CopyButton, PlainCode } from './docs/code-block';
import { loadLibrary, showState, type PreviewState } from './docs/live';
import { SegTabs } from './docs/seg-tabs';

type Example = { id: string; component: string; name: string; label: string; layout: 'row' | 'column' | 'block'; code: string; demo?: DemoStep[] };
const all = examples as Example[];

// The page theme (style, hue, density, contrast, color scheme) comes from the Settings menu in the sidebar and reaches the
// stage through the attributes on <html>, so a preview has no theme controls of its own. Only the reading direction stays here:
// it is a property of the example, not of the site.
type Settings = { dir: 'ltr' | 'rtl' };
const DEFAULTS: Settings = { dir: 'ltr' };
const KEY = 'sp-docs-preview-3';

// One direction for every preview on the page, remembered per viewer.
let settings: Settings = DEFAULTS;
const listeners = new Set<() => void>();
let loaded = false;
const load = () => {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Settings> | null;
    if (saved?.dir === 'rtl' || saved?.dir === 'ltr') settings = { dir: saved.dir };
  } catch {
    /* storage blocked: keep the defaults */
  }
};
const store = {
  subscribe: (fn: () => void) => (listeners.add(fn), () => listeners.delete(fn)),
  get: () => (load(), settings),
  set: (patch: Partial<Settings>) => {
    settings = { ...settings, ...patch };
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      /* storage blocked: the setting still applies for this visit */
    }
    listeners.forEach(fn => fn());
  },
};
const useSettings = () => useSyncExternalStore(store.subscribe, store.get, () => DEFAULTS);

// One demo plays at a time on a page. Popups are exclusive: a menu that one demo opens closes the menu another demo has
// open, so two demos side by side would break each other. The preview playing holds the turn; previews on screen that
// want to play wait in order and the first one starts when the turn is free. Pressing Animate takes the turn.
const turn = {
  holder: null as symbol | null,
  stops: new Map<symbol, () => void>(),
  waiting: new Map<symbol, () => void>(),
  claim(id: symbol, force: boolean) {
    if (turn.holder && turn.holder !== id) {
      if (!force) return false;
      turn.stops.get(turn.holder)?.();
    }
    turn.holder = id;
    turn.waiting.delete(id);
    return true;
  },
  release(id: symbol) {
    if (turn.holder !== id) return;
    turn.holder = null;
    const next = turn.waiting.entries().next().value;
    if (next) {
      turn.waiting.delete(next[0]);
      next[1]();
    }
  },
};

const useReducedMotion = () =>
  useSyncExternalStore(
    fn => {
      const mq = matchMedia('(prefers-reduced-motion: reduce)');
      mq.addEventListener('change', fn);
      return () => mq.removeEventListener('change', fn);
    },
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false,
  );

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: React.ReactNode; title?: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="sp-preview-seg">
      {options.map(o => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} title={o.title} aria-label={o.title} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/**
 * A live example, after the Figma Preview part: the real components on a quiet stage, then a bar with Show code, the demo
 * controls and Copy code. `component="switch"` shows every example of that component as tabs, with a reading direction
 * control; `example="switch/states"` shows one.
 */
export function ComponentPreview({ component, example, title, description, story, facts }: { component?: string; example?: string; title?: string; description?: string; story?: string; facts?: string[] }) {
  const list = example ? all.filter(e => e.id === example) : all.filter(e => e.component === component);
  const s = useSettings();
  const [active, setActive] = useState(0);
  const [run, setRun] = useState(0);
  const [showCode, setShowCode] = useState(false);
  const [ready, setReady] = useState(false);
  const base = useId();
  const figureRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  // The demo: a pointer acts the example out. It starts by itself while the preview is on screen and loops, the way
  // designme.dev's cards do, until the visitor presses or types in the preview; Animate starts it again. With reduced
  // motion it never starts by itself and plays once.
  const [playing, setPlaying] = useState(false);
  const tookOver = useRef(false);
  const onScreen = useRef(false);
  const self = useRef(Symbol('preview'));

  useEffect(() => {
    let live = true;
    loadLibrary().then(() => live && setReady(true));
    return () => void (live = false);
  }, []);

  const current0 = list[Math.min(active, list.length - 1)];
  useEffect(() => {
    if (ready) stageRef.current?.querySelectorAll<HTMLElement>('[data-state]').forEach(el => void showState(el, el.dataset.state as PreviewState));
  }, [ready, current0?.id, run]);
  const demo = current0?.demo;
  const hasDemo = !!demo?.length;

  useEffect(() => {
    const el = figureRef.current;
    if (!el || !hasDemo) return;
    const id = self.current;
    const start = () => {
      if (!turn.claim(id, false)) return;
      setRun(r => r + 1);
      setPlaying(true);
    };
    // Another preview taking the turn pauses this one; it waits again while it is on screen.
    turn.stops.set(id, () => {
      setPlaying(false);
      if (onScreen.current && !tookOver.current && !reduce) turn.waiting.set(id, start);
    });
    const io = new IntersectionObserver(([entry]) => {
      onScreen.current = entry.isIntersecting;
      if (!entry.isIntersecting) {
        turn.waiting.delete(id);
        setPlaying(false);
      } else if (!tookOver.current && !reduce) {
        turn.waiting.set(id, start);
        start();
      }
    }, { threshold: 0.5 });
    io.observe(el);
    return () => {
      io.disconnect();
      turn.waiting.delete(id);
      turn.stops.delete(id);
      turn.release(id);
    };
  }, [hasDemo, reduce]);

  // Give the turn back whenever this preview stops playing.
  useEffect(() => {
    if (!playing) turn.release(self.current);
  }, [playing]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!playing || !ready || !stage) return;
    let cancelled = false;
    let player: DemoRun | undefined;
    let again: ReturnType<typeof setTimeout> | undefined;
    const tags = [...new Set([...current0.code.matchAll(/<(sp-[a-z-]+)/g)].map(m => m[1]))];
    // The new elements upgrade and play their entrance first, then the pointer comes in.
    const start = setTimeout(async () => {
      await Promise.all(tags.map(t => customElements.whenDefined(t)));
      if (cancelled) return;
      // An example without its own demo gets one built from what is on the stage, played once.
      const steps = demo?.length ? demo : autoDemo(stage);
      if (!steps.length) return setPlaying(false);
      player = playDemo(stage, steps, {
        reduce,
        onEnd: (finished, problem) => {
          if (cancelled) return;
          // Checks read these: how many times the demo has played to the end, and why it stopped if a step broke.
          if (finished) stage.dataset.demoRuns = String(Number(stage.dataset.demoRuns ?? 0) + 1);
          if (problem) stage.dataset.demoError = problem;
          if (!finished) {
            tookOver.current = true;
            setPlaying(false);
          } else if (reduce || !onScreen.current || !hasDemo) setPlaying(false);
          // Hold the end for two beats, then start again from a fresh copy.
          else again = setTimeout(() => !cancelled && setRun(r => r + 1), 2 * BEAT);
        },
      });
    }, 3 * BEAT);
    return () => {
      cancelled = true;
      clearTimeout(start);
      clearTimeout(again);
      player?.stop();
    };
  }, [playing, ready, current0?.id, run, reduce]);

  if (list.length === 0) {
    return <p className="sp-preview-missing">No example named {example ?? component}. Add one under content/examples and run pnpm examples:build.</p>;
  }
  const current = list[Math.min(active, list.length - 1)];
  const heading = title ?? (example ? current.label : undefined);

  const stageAttrs = { dir: s.dir };
  // `data-state` only tells this page which state to show; it is not part of the example's code.
  const code = current.code.replace(/ data-state="[^"]*"/g, '');

  return (
    <figure className="sp-preview not-prose" ref={figureRef}>
      {component || heading !== current.label || description ? (
        <div className="sp-preview-head">
          {list.length > 1 ? (
            <SegTabs label="Examples" idBase={base} tabs={list.map(e => ({ id: e.id, label: e.label }))} value={current.id} onChange={id => setActive(Math.max(0, list.findIndex(e => e.id === id)))} />
          ) : heading || description ? (
            <div className="sp-preview-title">
              {heading ? <p className="sp-preview-name">{heading}</p> : null}
              {description ? <p className="sp-preview-desc">{description}</p> : null}
            </div>
          ) : (
            <span />
          )}
          <Segmented label="Direction" value={s.dir} onChange={v => store.set({ dir: v })} options={[{ value: 'ltr', label: 'LTR' }, { value: 'rtl', label: 'RTL' }]} />
        </div>
      ) : null}

      <div className="sp-preview-stage" ref={stageRef} data-playing={playing ? '' : undefined} {...stageAttrs} role={list.length > 1 ? 'tabpanel' : undefined} id={`${base}-panel`} aria-labelledby={list.length > 1 ? `${base}-tab-${current.id}` : undefined} data-ready={ready ? '' : undefined}>
        <div key={`${current.id}-${run}`} className="sp-preview-canvas" data-layout={current.layout} dangerouslySetInnerHTML={{ __html: current.code }} />
      </div>

      {facts?.length ? (
        <ul className="sp-preview-facts" aria-label="Motion">
          {facts.map(f => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      ) : null}

      <div className="sp-preview-foot">
        <button type="button" className="sp-preview-show" aria-expanded={showCode} aria-controls={`${base}-code`} onClick={() => setShowCode(v => !v)}>
          <ChevronDown aria-hidden />
          {showCode ? 'Hide code' : 'Show code'}
        </button>
        <div className="sp-preview-actions">
          <button
            type="button"
            className="sp-icon-control"
            aria-pressed={playing}
            aria-label="Demo"
            title={playing ? 'Stop the demo' : 'Watch a pointer use this example'}
            onClick={() => {
              if (playing) {
                tookOver.current = true;
                setPlaying(false);
              } else {
                tookOver.current = false;
                turn.claim(self.current, true);
                setRun(r => r + 1);
                setPlaying(true);
              }
            }}
          >
            {playing ? <Square aria-hidden /> : <MousePointer2 aria-hidden />}
          </button>
          <button type="button" className="sp-icon-control" aria-label="Replay entrance" title="Replay entrance" onClick={() => setRun(r => r + 1)}>
            <RotateCcw aria-hidden />
          </button>
          {story ? (
            <a className="sp-icon-control" href={storybookUrl(`?path=/story/${encodeURIComponent(story)}`)} target="_blank" rel="noreferrer" aria-label="Open in Storybook" title="Open in Storybook">
              <BookOpen aria-hidden />
            </a>
          ) : null}
          <CopyButton className="sp-docs-button" label="Copy code" text={code}>
            Copy code
          </CopyButton>
        </div>
      </div>

      <div id={`${base}-code`} className="sp-preview-code" data-open={showCode ? '' : undefined} inert={!showCode}>
        <div>
          <PlainCode code={code} />
        </div>
      </div>
    </figure>
  );
}
