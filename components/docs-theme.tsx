"use client";

import { useSyncExternalStore } from "react";
import { DEFAULTS, THEME_KEY, type SiteTheme } from "@/lib/docs-theme";

/**
 * The docs site's own theme, set from the Settings menu in the sidebar, after designme.dev. Style, hue, density and contrast are the Spartan
 * theme attributes on <html>, so the whole page (sidebar, text, every live preview that has not been given its own
 * setting) follows. The color scheme is set in the same menu through Fumadocs' theme provider; it writes the same attribute family.
 *
 * The choice is remembered per visitor. THEME_SCRIPT applies it before first paint so the page does not flash Atlas Blue.
 */
let theme: SiteTheme = DEFAULTS;
let loaded = false;
const listeners = new Set<() => void>();

export function apply(t: SiteTheme) {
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
