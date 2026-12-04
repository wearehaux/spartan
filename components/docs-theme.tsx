"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Check, Monitor, Moon, SlidersHorizontal, Sun } from "lucide-react";
import { useTheme } from "fumadocs-ui/provider/base";
import {
  DEFAULTS,
  DENSITIES,
  HUES,
  STYLES,
  THEME_KEY,
  type SiteTheme,
} from "@/lib/docs-theme";

/**
 * The docs site's own theme, set from the top bar, after designme.dev. Style, hue, density and contrast are the Spartan
 * theme attributes on <html>, so the whole page (sidebar, text, every live preview that has not been given its own
 * setting) follows. The color scheme is the sun and moon toggle Fumadocs already has; it writes the same attribute family.
 *
 * The choice is remembered per visitor. THEME_SCRIPT applies it before first paint so the page does not flash Atlas Blue.
 */
let theme: SiteTheme = DEFAULTS;
let loaded = false;
const listeners = new Set<() => void>();

function apply(t: SiteTheme) {
  const h = document.documentElement;
  h.setAttribute("data-sp-mode-style", t.style);
  h.setAttribute("data-sp-mode-primary", t.hue);
  h.setAttribute("data-sp-mode-density", t.density);
  if (t.highContrast) h.setAttribute("data-sp-mode-contrast", "High");
  else h.removeAttribute("data-sp-mode-contrast");
}

const load = () => {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const saved = JSON.parse(
      localStorage.getItem(THEME_KEY) ?? "null",
    ) as Partial<SiteTheme> | null;
    if (saved) theme = { ...DEFAULTS, ...saved };
  } catch {
    /* storage blocked: the defaults apply for this visit */
  }
};

export const siteTheme = {
  subscribe: (fn: () => void) => (
    listeners.add(fn),
    () => listeners.delete(fn)
  ),
  get: () => (load(), theme),
  set(patch: Partial<SiteTheme>) {
    theme = { ...siteTheme.get(), ...patch };
    apply(theme);
    try {
      localStorage.setItem(THEME_KEY, JSON.stringify(theme));
    } catch {
      /* storage blocked: the theme still applies for this visit */
    }
    listeners.forEach((fn) => fn());
  },
  reset: () => siteTheme.set(DEFAULTS),
};

/** The page's current theme. Server and first client render use the defaults, so hydration matches. */
export const useSiteTheme = () =>
  useSyncExternalStore(siteTheme.subscribe, siteTheme.get, () => DEFAULTS);

const swatch = (hue: SiteTheme["hue"]) =>
  `var(--sp-prim-color-brand-${hue.toLowerCase()}-600)`;

function HueDots({
  value,
  onChange,
}: {
  value: SiteTheme["hue"];
  onChange: (h: SiteTheme["hue"]) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Primary color" className="sp-theme-hues">
      {HUES.map((h) => (
        <button
          key={h}
          type="button"
          role="radio"
          aria-checked={value === h}
          aria-label={h}
          title={h}
          onClick={() => onChange(h)}
          style={{ ["--dot" as string]: swatch(h) }}
        >
          <Check aria-hidden />
        </button>
      ))}
    </div>
  );
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="sp-preview-seg">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={value === o}
          onClick={() => onChange(o)}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

const SCHEMES = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
] as const;

/** Light, Dark or follow the system. Fumadocs' theme provider stores the choice and writes the Spartan color scheme attribute. */
function SchemeSwitch() {
  const { theme, setTheme } = useTheme();
  // The saved theme is unknown until the client has mounted, so nothing is shown as selected before that.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  return (
    <div
      role="radiogroup"
      aria-label="Color scheme"
      className="sp-preview-seg sp-theme-scheme"
    >
      {SCHEMES.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={mounted && theme === value}
          aria-label={label}
          title={label}
          onClick={() => setTheme(value)}
        >
          <Icon aria-hidden />
        </button>
      ))}
    </div>
  );
}

/** The sticky bar above the docs layout: Style and primary color inline, the rest in a menu. */
export function ThemeBar() {
  const t = useSiteTheme();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const id = useId();

  // Hydration: until the client has read the saved theme, the controls show the defaults the server rendered.
  useEffect(() => {
    siteTheme.get();
    apply(siteTheme.get());
  }, []);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("pointerdown", away);
    addEventListener("keydown", esc);
    return () => {
      removeEventListener("pointerdown", away);
      removeEventListener("keydown", esc);
    };
  }, [open]);

  const changed =
    t.style !== DEFAULTS.style ||
    t.hue !== DEFAULTS.hue ||
    t.density !== DEFAULTS.density ||
    t.highContrast;

  return (
    <div
      className="sp-theme-bar"
      role="toolbar"
      aria-label="Documentation theme"
    >
      <span className="sp-theme-label">Theme</span>
      <div role="radiogroup" aria-label="Style" className="sp-theme-styles">
        {STYLES.map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={t.style === s}
            onClick={() => siteTheme.set({ style: s })}
          >
            {s}
          </button>
        ))}
      </div>
      <span className="sp-theme-sep" aria-hidden />
      <HueDots value={t.hue} onChange={(hue) => siteTheme.set({ hue })} />
      <div className="sp-theme-right">
        <SchemeSwitch />
        <div className="sp-theme-more" ref={menuRef}>
          <button
            type="button"
            className="sp-theme-trigger"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen((o) => !o)}
          >
            <SlidersHorizontal aria-hidden />
            <span>Density and contrast</span>
          </button>
          {open ? (
            <div
              id={id}
              className="sp-theme-menu"
              role="group"
              aria-label="Density and contrast"
            >
              <div className="sp-theme-row">
                <span>Density</span>
                <Segmented
                  label="Density"
                  value={t.density}
                  options={DENSITIES}
                  onChange={(density) => siteTheme.set({ density })}
                />
              </div>
              <div className="sp-theme-row">
                <span>High contrast</span>
                <Segmented
                  label="High contrast"
                  value={t.highContrast ? "On" : "Off"}
                  options={["Off", "On"] as const}
                  onChange={(v) => siteTheme.set({ highContrast: v === "On" })}
                />
              </div>
              <button
                type="button"
                className="sp-theme-reset"
                disabled={!changed}
                onClick={() => siteTheme.reset()}
              >
                Reset to Atlas Blue
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
