import type { StorybookConfig } from '@storybook/web-components-vite';

const config: StorybookConfig = {
  framework: '@storybook/web-components-vite',
  stories: ['../src/**/*.stories.ts'],
  addons: ['@storybook/addon-docs', '@storybook/addon-vitest', '@storybook/addon-designs'],
  // The Phosphor license travels with the icons in every build.
  staticDirs: [{ from: './generated/licenses', to: '/licenses' }],
  core: { disableTelemetry: true },
};

export default config;
