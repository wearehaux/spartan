'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from 'react';
import { ArrowUpRight, Check, Monitor, Moon, Settings, Sun } from 'lucide-react';
import { useTheme } from 'fumadocs-ui/provider/base';
import { githubUrl, issuesUrl } from '@/lib/docs-site';
import { DENSITIES, HUES, STYLES, type SiteTheme } from '@/lib/docs-theme';
import { apply, siteTheme, useSiteTheme } from '../docs-theme';

/**
 * The Settings menu at the foot of the sidebar. Stacked cards: Appearance, Primary color, Style, Density and contrast,
 * then the project links. Every choice applies to the whole site at once through the same store as before (siteTheme), so
 * the data-sp-mode-* attributes and the saved choice are unchanged. Each card is a radio group with arrow-key movement;
 * High contrast is a switch. Escape or a click outside closes the panel and returns focus to the button.
 */

const SCHEMES = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'system', label: 'System', Icon: Monitor },
] as const;

/** Name and one-word character for each Style. The specimen in the card is drawn in that Style's radius and depth. */
const STYLE_NOTES: Record<SiteTheme['style'], string> = { Atlas: 'Balanced', Selene: 'Soft', Helios: 'Pill, depth', Ares: 'Square' };

/** The ramp stripes are real ramp steps of the hue, so the tile follows the tokens. */
const RAMP_STEPS = [100, 300, 500, 600, 800] as const;
const ramp = (hue: SiteTheme['hue']) => RAMP_STEPS.map(step => `var(--sp-prim-color-brand-${hue.toLowerCase()}-${step})`);

/**
 * One radio group. Arrow keys move the selection (and focus) to the next or previous option, wrapping at the ends, and
 * only the selected option is a Tab stop, like a native radio group.
 */
function RadioGroup<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
  children,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
  className?: string;
  children: (option: T, props: { role: 'radio'; 'aria-checked': boolean; tabIndex: number; onClick: () => void }) => ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: KeyboardEvent) => {
    const index = options.indexOf(value);
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const target = e.key === 'Home' ? 0 : e.key === 'End' ? options.length - 1 : step === undefined ? -1 : (index + step + options.length) % options.length;
    if (target < 0) return;
    e.preventDefault();
    onChange(options[target]);
    requestAnimationFrame(() => ref.current?.querySelectorAll<HTMLElement>('[role=radio]')[target]?.focus());
  };
  return (
    <div ref={ref} role="radiogroup" aria-label={label} className={className} onKeyDown={move}>
      {options.map(o => children(o, { role: 'radio', 'aria-checked': value === o, tabIndex: value === o ? 0 : -1, onClick: () => onChange(o) }))}
    </div>
  );
}

function Card({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section className="sp-tm-card" aria-labelledby={id}>
      <h2 id={id} className="sp-tm-title">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Specimen({ style }: { style: SiteTheme['style'] }) {
  return (
    <span className="sp-tm-specimen" data-style={style} aria-hidden>
      <span className="sp-tm-specimen-card">
        <span className="sp-tm-specimen-input" />
        <span className="sp-tm-specimen-button" />
      </span>
    </span>
  );
}

export function SettingsMenu() {
  const t = useSiteTheme();
  const { theme: scheme, setTheme } = useTheme();
  // The saved color scheme is unknown until the client has mounted, so nothing is shown as selected before that.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const ids = { scheme: useId(), hue: useId(), style: useId(), density: useId() };

  // Until the client has read the saved theme the controls show the defaults the server rendered.
  useEffect(() => {
    apply(siteTheme.get());
  }, []);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    addEventListener('pointerdown', away);
    addEventListener('keydown', esc);
    return () => {
      removeEventListener('pointerdown', away);
      removeEventListener('keydown', esc);
    };
  }, [open]);

  // Opening moves focus to the checked appearance option, so the keyboard can start right away.
  useEffect(() => {
    if (open) requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>('[role=radio][aria-checked=true]')?.focus());
  }, [open]);

  return (
    <div className="sp-tm" ref={rootRef}>
      <button ref={buttonRef} type="button" className="sp-docs-nav-item" aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={() => setOpen(o => !o)}>
        <Settings aria-hidden />
        <span>Settings</span>
      </button>
      {open ? (
        <div id={panelId} role="dialog" aria-label="Settings" className="sp-tm-panel">
          <Card title="Appearance" id={ids.scheme}>
            <RadioGroup label="Appearance" value={(mounted ? (scheme ?? 'system') : '') as 'light'} options={SCHEMES.map(s => s.value)} onChange={setTheme} className="sp-tm-seg sp-tm-seg-wide">
              {(value, props) => {
                const { label, Icon } = SCHEMES.find(s => s.value === value)!;
                return (
                  <button key={value} type="button" {...props}>
                    <Icon aria-hidden />
                    {label}
                  </button>
                );
              }}
            </RadioGroup>
          </Card>

          <Card title="Primary color" id={ids.hue}>
            <RadioGroup label="Primary color" value={t.hue} options={HUES} onChange={hue => siteTheme.set({ hue })} className="sp-tm-hues">
              {(hue, props) => (
                <button key={hue} type="button" className="sp-tm-hue" {...props}>
                  <span className="sp-tm-ramp">
                    {ramp(hue).map(color => (
                      <span key={color} style={{ background: color }} />
                    ))}
                    {t.hue === hue ? (
                      <span className="sp-tm-check">
                        <Check aria-hidden />
                      </span>
                    ) : null}
                  </span>
                  <span className="sp-tm-hue-name">{hue}</span>
                </button>
              )}
            </RadioGroup>
          </Card>

          <Card title="Style" id={ids.style}>
            <RadioGroup label="Style" value={t.style} options={STYLES} onChange={style => siteTheme.set({ style })} className="sp-tm-styles">
              {(style, props) => (
                <button key={style} type="button" className="sp-tm-style" {...props}>
                  <Specimen style={style} />
                  <span className="sp-tm-style-label">
                    <span className="sp-tm-style-name">{style}</span>
                    <span className="sp-tm-style-note">{STYLE_NOTES[style]}</span>
                  </span>
                </button>
              )}
            </RadioGroup>
          </Card>

          <section className="sp-tm-card sp-tm-rows" aria-label="Density and contrast">
            <div className="sp-tm-row">
              <span id={ids.density}>Density</span>
              <RadioGroup label="Density" value={t.density} options={DENSITIES} onChange={density => siteTheme.set({ density })} className="sp-tm-seg">
                {(density, props) => (
                  <button key={density} type="button" {...props}>
                    {density}
                  </button>
                )}
              </RadioGroup>
            </div>
            <div className="sp-tm-row">
              <span id={`${ids.density}-contrast`}>High contrast</span>
              <button type="button" role="switch" aria-checked={t.highContrast} aria-labelledby={`${ids.density}-contrast`} className="sp-tm-switch" onClick={() => siteTheme.set({ highContrast: !t.highContrast })}>
                <span />
              </button>
            </div>
          </section>

          <section className="sp-tm-card sp-tm-links" aria-label="Project links">
            <a href={githubUrl} target="_blank" rel="noreferrer">
              GitHub
              <ArrowUpRight aria-hidden />
            </a>
            <a href={issuesUrl} target="_blank" rel="noreferrer">
              Report an issue
              <ArrowUpRight aria-hidden />
            </a>
          </section>
        </div>
      ) : null}
    </div>
  );
}
