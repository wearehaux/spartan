'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, Contrast, Maximize, Minimize, Moon, RotateCcw } from 'lucide-react';
import { useTheme } from 'fumadocs-ui/provider/base';
import { DENSITIES, HUES, STYLES } from '@/lib/docs-theme';
import { ICONS, defaultsOf, keyOf, playgrounds, toHtml, type Control, type Values } from '@/lib/playgrounds';
import { useSiteTheme } from '../docs-theme';
import { CopyButton, PlainCode } from './code-block';
import { InstallControl } from './install-control';
import { showState, useLibrary, type PreviewState } from './live';

type Option = { value: string; label: string };
type LitProps = Record<string, unknown> & { onValue: (v: string | boolean) => void };

/** One Spartan form control. Data goes in as properties and the value comes back from its native change or input event. */
function LitControl({ tag, event = 'change', onValue, ...props }: LitProps & { tag: string; event?: 'change' | 'input' }) {
  const ref = useRef<HTMLElement>(null);
  const latest = useRef(onValue);
  useEffect(() => {
    latest.current = onValue;
    const el = ref.current as (HTMLElement & Record<string, unknown>) | null;
    if (el) for (const [key, value] of Object.entries(props)) if (el[key] !== value) el[key] = value;
  });
  useEffect(() => {
    const el = ref.current as (HTMLElement & { value?: string; checked?: boolean }) | null;
    const listen = () => latest.current(tag === 'sp-switch' ? !!el?.checked : (el?.value ?? ''));
    el?.addEventListener(event, listen);
    return () => el?.removeEventListener(event, listen);
  }, [tag, event]);
  const Tag = tag as 'div';
  return <Tag ref={ref as React.Ref<HTMLDivElement>} />;
}

// Option lists are constants, so a render does not hand the control a new array.
const toOptions = (values: readonly string[]): Option[] => values.map(value => ({ value, label: value }));
const STYLE_OPTIONS = toOptions(STYLES);
const HUE_OPTIONS = toOptions(HUES);
const DENSITY_OPTIONS = toOptions(DENSITIES);
const DIR_OPTIONS = [{ value: 'ltr', label: 'LTR' }, { value: 'rtl', label: 'RTL' }];
const ICON_OPTIONS = [{ value: 'none', label: 'None' }, ...Object.entries(ICONS).map(([value, i]) => ({ value, label: i.label }))];
const STATE_OPTIONS = [{ value: 'default', label: 'Default' }, { value: 'hover', label: 'Hover' }, { value: 'active', label: 'Pressed' }, { value: 'focus-visible', label: 'Focus' }];

const Select = ({ label, value, options, onValue }: { label: string; value: string; options: Option[]; onValue: (v: string) => void }) => (
  <LitControl tag="sp-select" size="sm" ariaLabel={label} items={options} value={value} onValue={v => onValue(String(v))} />
);

function Field({ control, value, onValue }: { control: Control; value: string | boolean; onValue: (v: string | boolean) => void }) {
  const label = control.label;
  if (control.kind === 'switch') return <LitControl tag="sp-switch" size="sm" ariaLabel={label} checked={value === true} onValue={onValue} />;
  if (control.kind === 'text') return <LitControl tag="sp-input" event="input" size="sm" ariaLabel={label} value={String(value)} onValue={onValue} />;
  if (control.kind === 'choice') return <LitControl tag="sp-segmented-control" size="sm" ariaLabel={label} items={control.options} value={String(value)} onValue={onValue} />;
  const options = control.kind === 'icon' ? ICON_OPTIONS : control.kind === 'state' ? STATE_OPTIONS : control.options;
  return <Select label={label} value={String(value)} options={options} onValue={onValue} />;
}

function Group({ name, count, children }: { name: string; count: number; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const id = useId();
  return (
    <section className="sp-pg-group">
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(o => !o)}>
          <span>{name}</span>
          <small aria-hidden>{count}</small>
          <ChevronDown aria-hidden />
        </button>
      </h3>
      <div id={id} hidden={!open}>
        {children}
      </div>
    </section>
  );
}

type Theme = { style: string; hue: string; density: string; dir: string; scheme: string; contrast: string };

const ATTRS: [keyof Theme, string][] = [
  ['style', 'data-sp-mode-style'],
  ['hue', 'data-sp-mode-primary'],
  ['density', 'data-sp-mode-density'],
  ['scheme', 'data-sp-mode-color-scheme'],
  ['contrast', 'data-sp-mode-contrast'],
  ['dir', 'dir'],
];

/**
 * The live demo of one component: theme controls above the real element, its properties beside it and the matching HTML
 * below. The theme starts from the site's Settings; only what the reader changes here is written into the code.
 */
export function Playground({ name }: { name: string }) {
  const spec = playgrounds[name];
  const site = useSiteTheme();
  const { resolvedTheme } = useTheme();
  const ready = useLibrary();
  const [values, setValues] = useState<Values>(() => defaultsOf(spec));
  const [changed, setChanged] = useState<Partial<Theme>>({});
  const [full, setFull] = useState(false);
  const [canFull, setCanFull] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const base: Theme = { style: site.style, hue: site.hue, density: site.density, dir: 'ltr', scheme: ready && resolvedTheme === 'dark' ? 'Dark' : 'Light', contrast: site.highContrast ? 'High' : 'Normal' };
  const theme: Theme = { ...base, ...changed };
  const setTheme = (patch: Partial<Theme>) => setChanged(c => ({ ...c, ...patch }));

  const element = toHtml(spec, values);
  const overrides = ATTRS.filter(([key]) => theme[key] !== base[key]).map(([key, attr]) => `${attr}="${theme[key]}"`);
  const code = overrides.length ? `<div ${overrides.join(' ')}>\n${element.replace(/^/gm, '  ')}\n</div>` : element;
  // The panel shows icons as one short line; Copy gives the whole path.
  const shown = code.replace(/(<svg slot="[^"]+")[^>]*>.*?<\/svg>/g, '$1>…</svg>');

  const state = String(values['(state)'] ?? 'default');
  useEffect(() => {
    const host = stageRef.current?.querySelector(spec.tag);
    if (ready && host) void showState(host, state === 'default' ? null : (state as PreviewState));
  }, [ready, state, element, spec.tag]);

  useEffect(() => {
    setCanFull(document.fullscreenEnabled);
    const sync = () => setFull(document.fullscreenElement === rootRef.current);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  const dark = theme.scheme === 'Dark';
  const high = theme.contrast === 'High';

  return (
    <div className="sp-pg-wrap not-prose">
      <InstallControl />
      <figure className="sp-pg" ref={rootRef} data-ready={ready ? '' : undefined} aria-label="Live demo">
        <div className="sp-pg-bar" role="group" aria-label="Theme of the demo">
          <Select label="Style" value={theme.style} options={STYLE_OPTIONS} onValue={style => setTheme({ style })} />
          <Select label="Primary color" value={theme.hue} options={HUE_OPTIONS} onValue={hue => setTheme({ hue })} />
          <Select label="Density" value={theme.density} options={DENSITY_OPTIONS} onValue={density => setTheme({ density })} />
          <Select label="Direction" value={theme.dir} options={DIR_OPTIONS} onValue={dir => setTheme({ dir })} />
          <button type="button" className="sp-icon-control" aria-pressed={dark} aria-label="Dark mode" title="Dark mode" onClick={() => setTheme({ scheme: dark ? 'Light' : 'Dark' })}>
            <Moon aria-hidden />
          </button>
          <button type="button" className="sp-icon-control" aria-pressed={high} aria-label="High contrast" title="High contrast" onClick={() => setTheme({ contrast: high ? 'Normal' : 'High' })}>
            <Contrast aria-hidden />
          </button>
          <span className="sp-pg-gap" />
          <button
            type="button"
            className="sp-icon-control"
            aria-label="Reset the demo"
            title="Reset"
            onClick={() => {
              setValues(defaultsOf(spec));
              setChanged({});
            }}
          >
            <RotateCcw aria-hidden />
          </button>
          {canFull ? (
            <button type="button" className="sp-icon-control" aria-label={full ? 'Exit full screen' : 'Full screen'} title={full ? 'Exit full screen' : 'Full screen'} onClick={() => void (full ? document.exitFullscreen() : rootRef.current?.requestFullscreen())}>
              {full ? <Minimize aria-hidden /> : <Maximize aria-hidden />}
            </button>
          ) : null}
        </div>
        <div className="sp-pg-main">
          <div
            ref={stageRef}
            className="sp-pg-stage"
            data-sp-mode-style={theme.style}
            data-sp-mode-primary={theme.hue}
            data-sp-mode-density={theme.density}
            data-sp-mode-color-scheme={theme.scheme}
            data-sp-mode-contrast={theme.contrast}
            dir={theme.dir}
            dangerouslySetInnerHTML={{ __html: element }}
          />
          <div className="sp-pg-panel" role="group" aria-label="Properties">
            {spec.groups.map(group => (
              <Group key={group.name} name={group.name} count={group.controls.length}>
                {group.controls.map(control => {
                  const key = keyOf(control);
                  return (
                    <div key={key} className="sp-pg-row">
                      <span aria-hidden>{control.label}</span>
                      <Field control={control} value={values[key]} onValue={v => setValues(all => ({ ...all, [key]: v }))} />
                    </div>
                  );
                })}
              </Group>
            ))}
          </div>
        </div>
        <div className="sp-pg-code">
          <PlainCode code={shown} />
          <CopyButton className="sp-docs-button" label="Copy code" text={code}>
            Copy code
          </CopyButton>
        </div>
      </figure>
    </div>
  );
}
