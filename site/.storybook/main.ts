import type { StorybookConfig } from '@storybook/react-vite';

// The test component workshop of the step pack. Telemetry and the "what's new" check are off: the
// workshop makes no outside request.
const config: StorybookConfig = {
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  framework: '@storybook/react-vite',
  // The development server answers on any host name, so it can sit behind the address of a container
  // (https://<project>.ddev.site); a static build is not concerned.
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    server: { ...viteConfig.server, allowedHosts: true },
  }),
  core: {
    disableTelemetry: true,
    disableWhatsNewNotifications: true,
  },
};

export default config;
