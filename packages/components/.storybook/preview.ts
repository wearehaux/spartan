import type { Preview } from '@storybook/web-components-vite';
import '@iroshandezilva/spartan-tokens/tokens.css';
import '@ui-sdk/core/web.css';
import '../src/index.js';
import { COLOR_SCHEMES, DENSITIES, HUES, STYLES, applyTheme, fromLegacyTheme, type ThemeConfig } from '../src/theme.js';
import './preview.css';
import { configure } from 'storybook/test';

// ui-sdk parts load lazily, so the first story in a file can take longer than one second to settle when the
// whole suite runs in parallel. A longer waitFor timeout keeps those stories from failing on load time alone.
configure({ asyncUtilTimeout: 4000 });

// Six independent globals, each one a Storybook URL parameter (for example
// ?globals=style:Helios;theme:Dark;highContrast:!true;hue:Purple;density:Compact;direction:rtl), so a
// shared link reproduces the exact combination. Style, theme, hue, density, and direction are toolbar
// dropdowns that show their current value; High contrast is an on/off toggle registered in manager.tsx.
// Direction sets the native `dir` on the document root. That is the whole direction contract:
// components use logical properties and inherit it, and a nested `dir` overrides it.
const dropdown = (label: string, description: string, values: readonly string[]) => ({
  name: label,
  description,
  toolbar: { title: label, icon: 'mirror' as const, items: values.map(value => ({ value, title: `${label}: ${value}` })), dynamicTitle: true },
});

const DIRECTIONS = ['ltr', 'rtl'] as const;
const DEFAULTS = { style: 'Atlas', theme: 'Light', highContrast: false, hue: 'Blue', density: 'Relaxed', direction: 'ltr' } as const;
const pick = <T extends string>(allowed: readonly T[], value: unknown, fallback: T): T => (allowed.includes(value as T) ? (value as T) : fallback);

// Components load their ui-sdk parts lazily, so a story can render before those parts register. Waiting for them
// once before the first story means a play function never clicks an element whose behavior is not wired yet.
let uiSdkReady: Promise<unknown> | undefined;
const loadUiSdk = () =>
  (uiSdkReady ??= Promise.all([
    import('@ui-sdk/web/accordion'),
    import('@ui-sdk/web/alert-dialog'),
    import('@ui-sdk/web/autocomplete'),
    import('@ui-sdk/web/button'),
    import('@ui-sdk/web/calendar'),
    import('@ui-sdk/web/checkbox'),
    import('@ui-sdk/web/combobox'),
    import('@ui-sdk/web/date-picker'),
    import('@ui-sdk/web/dialog'),
    import('@ui-sdk/web/drawer'),
    import('@ui-sdk/web/file-input'),
    import('@ui-sdk/web/hover-card'),
    import('@ui-sdk/web/input'),
    import('@ui-sdk/web/menu'),
    import('@ui-sdk/web/meter'),
    import('@ui-sdk/web/pagination'),
    import('@ui-sdk/web/popover'),
    import('@ui-sdk/web/progress'),
    import('@ui-sdk/web/radio'),
    import('@ui-sdk/web/segmented-control'),
    import('@ui-sdk/web/select'),
    import('@ui-sdk/web/separator'),
    import('@ui-sdk/web/slider'),
    import('@ui-sdk/web/switch'),
    import('@ui-sdk/web/tabs'),
    import('@ui-sdk/web/textarea'),
    import('@ui-sdk/web/toast'),
    import('@ui-sdk/web/toggle'),
    import('@ui-sdk/web/tooltip')
  ]));

const preview: Preview = {
  loaders: [async () => { await loadUiSdk(); return {}; }],
  globalTypes: {
    style: dropdown('Style', 'Visual style', STYLES),
    theme: dropdown('Theme', 'Color scheme', COLOR_SCHEMES),
    highContrast: { name: 'High contrast', description: 'High contrast on or off, for every style and both color schemes' },
    hue: dropdown('Hue', 'Brand hue', HUES),
    density: dropdown('Density', 'Density', DENSITIES),
    direction: dropdown('Direction', 'Text direction, set as `dir` on the document root', DIRECTIONS),
  },
  initialGlobals: { ...DEFAULTS },
  decorators: [
    (story, context) => {
      const g = context.globals as Record<string, unknown>;
      let colorScheme = pick(COLOR_SCHEMES, g.theme, DEFAULTS.theme);
      let highContrast = g.highContrast === true;
      // A link from before high contrast became its own toggle may carry theme:"Dark High Contrast".
      if (typeof g.theme === 'string' && /High Contrast$/.test(g.theme)) ({ colorScheme, highContrast } = { ...fromLegacyTheme(g.theme), highContrast: true });
      const config: ThemeConfig = {
        style: pick(STYLES, g.style, DEFAULTS.style),
        colorScheme,
        highContrast,
        hue: pick(HUES, g.hue, DEFAULTS.hue),
        density: pick(DENSITIES, g.density, DEFAULTS.density),
      };
      // Every setting on one element: the document root, which the canvas and the Docs previews share.
      applyTheme(document.documentElement, config);
      document.documentElement.dir = pick(DIRECTIONS, g.direction, DEFAULTS.direction);
      return story();
    },
  ],
  parameters: {
    controls: { expanded: true },
    layout: 'centered',
  },
  tags: ['autodocs'],
};

export default preview;
