import type { Preview } from '@storybook/react-vite';

import '../src/components/workshop.css';

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
      },
    },
    // The accessibility checks run on every story and show in the panel; they fail no build.
    a11y: {
      test: 'todo',
    },
  },
};

export default preview;
