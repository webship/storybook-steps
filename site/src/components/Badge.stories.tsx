import type { Meta, StoryObj } from '@storybook/react-vite';

import { Badge } from './Badge';

const meta = {
  title: 'Components/Badge',
  component: Badge,
  tags: ['autodocs'],
  args: { label: 'Messages', count: 3 },
  argTypes: {
    count: { control: { type: 'range', min: 0, max: 99, step: 1 } },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = {
  args: { label: 'Inbox', count: 0 },
};

/** Light text on a light badge: the accessibility checks report its contrast. */
export const LowContrast: Story = {
  args: { label: 'Draft', count: 1, backgroundColor: 'rgb(230, 230, 230)', color: 'rgb(200, 200, 200)' },
};
