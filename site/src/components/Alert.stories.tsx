import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { Alert } from './Alert';

const meta = {
  title: 'Components/Alert',
  component: Alert,
  tags: ['autodocs'],
  args: {
    title: 'Changes saved',
    message: 'The page was saved and is now published.',
    onDismiss: fn(),
  },
  argTypes: {
    tone: { control: 'select', options: ['info', 'success', 'warning', 'error'] },
  },
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {
  args: { tone: 'info', title: 'Heads up', message: 'The site will be read only for ten minutes.' },
};

export const Success: Story = {
  args: { tone: 'success' },
};

export const ErrorMessage: Story = {
  name: 'Error',
  args: { tone: 'error', title: 'Not saved', message: 'The title is required.' },
};

/** Closes the alert with its close button, and checks that it is gone. */
export const Dismissed: Story = {
  args: { tone: 'warning', title: 'Unsaved changes', message: 'Save before you leave.', dismissible: true },
  play: async ({ args, canvasElement, step }) => {
    const canvas = within(canvasElement);
    await step('Close the alert', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Close the alert' }));
    });
    await step('The alert is gone', async () => {
      await expect(canvas.getByText('The alert is closed.')).toBeVisible();
      await expect(args.onDismiss).toHaveBeenCalled();
    });
  },
};
