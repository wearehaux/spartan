import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';

import { playwright } from '@vitest/browser-playwright';

const dirname =
  typeof __dirname !== 'undefined' ? __dirname : path.dirname(fileURLToPath(import.meta.url));

// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
export default defineConfig({
  // Pre-bundle new Lit directives so a cold browser test run does not reload
  // the test modules midway through Vitest's suite collection. The ui-sdk
  // entries are loaded lazily, so list them for the same reason.
  optimizeDeps: { include: ['lit/directives/if-defined.js', 'lit/directives/live.js', 'lit/static-html.js', 'lit/directives/repeat.js', '@ui-sdk/web/accordion', '@ui-sdk/web/button', '@ui-sdk/web/checkbox', '@ui-sdk/web/input', '@ui-sdk/web/segmented-control', '@ui-sdk/web/separator', '@ui-sdk/web/slider', '@ui-sdk/web/switch', '@ui-sdk/web/tabs', '@ui-sdk/web/textarea', '@ui-sdk/web/toggle', '@ui-sdk/web/tooltip', '@ui-sdk/web/popover', '@ui-sdk/web/dialog', '@ui-sdk/web/alert-dialog', '@ui-sdk/web/drawer', '@ui-sdk/web/toast', '@ui-sdk/core/toast', '@ui-sdk/core/overlays', '@ui-sdk/web/hover-card', '@ui-sdk/web/menu', '@ui-sdk/web/pagination', '@ui-sdk/web/progress', '@ui-sdk/web/meter', '@ui-sdk/web/select', '@ui-sdk/web/radio', '@ui-sdk/web/combobox', '@ui-sdk/web/token-input', '@ui-sdk/web/calendar', '@ui-sdk/web/date-picker', '@ui-sdk/web/date-input', '@ui-sdk/web/file-input', '@ui-sdk/web/field', '@ui-sdk/web/label', '@ui-sdk/web/autocomplete'] },
  test: {
    projects: [
      {
        extends: true,
        plugins: [
          // The plugin will run tests for the stories defined in your Storybook config
          // See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
          storybookTest({ configDir: path.join(dirname, '.storybook') }),
        ],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});
