'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { DynamicCodeBlock } from 'fumadocs-ui/components/dynamic-codeblock';
import { Check, ChevronDown, Copy, ExternalLink, Moon, MousePointer2, RotateCcw, Square, Sun } from 'lucide-react';
import examples from '@/lib/examples.generated.json';
import type { DemoStep } from '@/lib/preview-demo';
import { autoDemo, BEAT, playDemo, type DemoRun } from './preview-demo-runner';
import { storybookUrl } from './storybook-embed';
import { siteTheme, useSiteTheme } from './docs-theme';

type Example = { id: string; component: string; name: string; label: string; layout: 'row' | 'column' | 'block'; code: string; demo?: DemoStep[] };
const all = examples as Example[];

// The theme axes match packages/components/src/theme.ts. Each one is a data attribute that inherits, so the
// preview sets them on its own stage and the rest of the page keeps its theme.
const STYLES = ['Atlas', 'Selene', 'Helios', 'Ares'] as const;
// Style, scheme and density are null until a preview's own control is used: the stage then follows the page theme set in
// the top bar. Choosing one here overrides the page for every preview, and the next change in the top bar clears it.
type Settings = { style: (typeof STYLES)[number] | null; scheme: 'Light' | 'Dark' | null; dir: 'ltr' | 'rtl'; density: 'Relaxed' | 'Compact' | null };
const DEFAULTS: Settings = { style: null, scheme: null, dir: 'ltr', density: null };
const KEY = 'sp-docs-preview-2';

// One setting for every preview on the page, remembered per viewer: picking Helios in one preview shows every
// example in Helios, the way a site-wide style switch does.
let settings: Settings = DEFAULTS;
const listeners = new Set<() => void>();
let loaded = false;
const load = () => {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Settings> | null;
    if (saved) settings = { ...DEFAULTS, ...saved };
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
// A change in the top bar is the newer choice: it clears what the previews overrode.
if (typeof window !== 'undefined') {
  let last = JSON.stringify(siteTheme.get());
  siteTheme.subscribe(() => {
    const now = JSON.stringify(siteTheme.get());
    if (now === last) return;
    last = now;
    store.set({ style: null, scheme: null, density: null });
  });
  // The page's color scheme changing, from the top bar or the system, also drops a preview's own Light or Dark.
  new MutationObserver(() => store.set({ scheme: null })).observe(document.documentElement, { attributes: true, attributeFilter: ['data-sp-mode-color-scheme'] });
}

// The component library registers every sp-* element. It is loaded once, in the browser only.
let library: Promise<unknown> | undefined;
const loadLibrary = () => (library ??= import('@spartan/components'));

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

// The page's own color scheme, so the Light and Dark switch shows which one the stage is following.
const usePageScheme = () =>
  useSyncExternalStore(
    fn => {
      const observer = new MutationObserver(fn);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-sp-mode-color-scheme'] });
      return () => observer.disconnect();
    },
    () => (document.documentElement.getAttribute('data-sp-mode-color-scheme') === 'Dark' ? 'Dark' : 'Light'),
    () => 'Light' as const,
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
 * A live example on a themed stage, after the NI docs and designme.dev: a header with the title and the theme
 * controls, a quiet stage with the real components, a footer with the variant tabs and the code actions, then
 * the exact HTML that rendered. `component="switch"` shows every example of that component as tabs;
 * `example="switch/states"` shows one.
 */
export function ComponentPreview({ component, example, title, description, story }: { component?: string; example?: string; title?: string; description?: string; story?: string }) {
  const list = example ? all.filter(e => e.id === example) : all.filter(e => e.component === component);
  const s = useSettings();
  const site = useSiteTheme();
  const pageScheme = usePageScheme();
  const [active, setActive] = useState(0);
  const [run, setRun] = useState(0);
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [ready, setReady] = useState(false);
  const base = useId();
  const tabsRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ x: number; w: number; animate: boolean } | null>(null);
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

  // The tab indicator slides when a pointer picks a tab and jumps for the keyboard and on first paint.
  const pointer = useRef(false);
  useEffect(() => {
    const tab = tabsRef.current?.querySelectorAll<HTMLElement>('[role=tab]')[active];
    if (tab) setIndicator(prev => ({ x: tab.offsetLeft, w: tab.offsetWidth, animate: !!prev && pointer.current }));
    pointer.current = false;
  }, [active, list.length]);

  const current0 = list[Math.min(active, list.length - 1)];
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

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(current.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };

  const onTabKey = (e: React.KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, Home: -active, End: list.length - 1 - active }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    const next = (active + step + list.length) % list.length;
    setActive(next);
    tabsRef.current?.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus();
  };

  const stageAttrs = {
    ...(s.style ? { 'data-sp-mode-style': s.style } : {}),
    ...(s.density ? { 'data-sp-mode-density': s.density } : {}),
    ...(s.scheme ? { 'data-sp-mode-color-scheme': s.scheme } : {}),
    dir: s.dir,
  };

  return (
    <figure className="sp-preview not-prose" ref={figureRef}>
      <div className="sp-preview-head">
        {heading || description ? (
          <div className="sp-preview-title">
            {heading ? <p className="sp-preview-name">{heading}</p> : null}
            {description ? <p className="sp-preview-desc">{description}</p> : null}
          </div>
        ) : (
          <span />
        )}
        <div className="sp-preview-theme">
          <label className="sp-preview-select">
            <span className="sr-only">Style</span>
            <select value={s.style ?? site.style} onChange={e => store.set({ style: e.target.value as Settings['style'] })}>
              {STYLES.map(v => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <ChevronDown aria-hidden />
          </label>
          <Segmented
            label="Color scheme"
            value={s.scheme ?? pageScheme}
            onChange={v => store.set({ scheme: v })}
            options={[
              { value: 'Light', label: <Sun aria-hidden />, title: 'Light' },
              { value: 'Dark', label: <Moon aria-hidden />, title: 'Dark' },
            ]}
          />
          <Segmented label="Direction" value={s.dir} onChange={v => store.set({ dir: v })} options={[{ value: 'ltr', label: 'LTR' }, { value: 'rtl', label: 'RTL' }]} />
          <Segmented
            label="Density"
            value={s.density ?? site.density}
            onChange={v => store.set({ density: v })}
            options={[
              { value: 'Relaxed', label: 'Relaxed' },
              { value: 'Compact', label: 'Compact' },
            ]}
          />
        </div>
      </div>

      <div className="sp-preview-stage" ref={stageRef} data-playing={playing ? '' : undefined} {...stageAttrs} role={list.length > 1 ? 'tabpanel' : undefined} id={`${base}-panel`} aria-labelledby={list.length > 1 ? `${base}-tab-${active}` : undefined} data-ready={ready ? '' : undefined}>
        <div key={`${current.id}-${run}`} className="sp-preview-canvas" data-layout={current.layout} dangerouslySetInnerHTML={{ __html: current.code }} />
      </div>

      <div className="sp-preview-foot">
        {list.length > 1 ? (
          <div role="tablist" aria-label="Examples" className="sp-preview-tabs" ref={tabsRef} onKeyDown={onTabKey}>
            {indicator ? <span className="sp-preview-ind" data-animate={indicator.animate ? '' : undefined} style={{ transform: `translateX(${indicator.x}px)`, width: indicator.w }} aria-hidden /> : null}
            {list.map((e, i) => (
              <button
                key={e.id}
                type="button"
                role="tab"
                id={`${base}-tab-${i}`}
                aria-selected={i === active}
                aria-controls={`${base}-panel`}
                tabIndex={i === active ? 0 : -1}
                onPointerDown={() => (pointer.current = true)}
                onClick={() => setActive(i)}
              >
                {e.label}
              </button>
            ))}
          </div>
        ) : (
          <span />
        )}
        <div className="sp-preview-actions">
          {(
            <button
              type="button"
              aria-pressed={playing}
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
              <span>{playing ? 'Stop' : 'Animate'}</span>
            </button>
          )}
          <button type="button" onClick={() => setRun(r => r + 1)} title="Replay the entrance">
            <RotateCcw aria-hidden />
            <span>Replay</span>
          </button>
          <button type="button" onClick={copy}>
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button type="button" aria-expanded={showCode} aria-controls={`${base}-code`} onClick={() => setShowCode(v => !v)}>
            <span>{showCode ? 'Hide code' : 'Show code'}</span>
            <ChevronDown aria-hidden className="sp-preview-chevron" data-open={showCode ? '' : undefined} />
          </button>
          {story ? (
            <a href={storybookUrl(`?path=/story/${encodeURIComponent(story)}`)} target="_blank" rel="noreferrer">
              <span>Storybook</span>
              <ExternalLink aria-hidden />
            </a>
          ) : null}
        </div>
      </div>

      <div id={`${base}-code`} className="sp-preview-code" data-open={showCode ? '' : undefined} inert={!showCode}>
        <div>
          <DynamicCodeBlock lang="html" code={current.code} codeblock={{ allowCopy: false }} />
        </div>
      </div>
    </figure>
  );
}
