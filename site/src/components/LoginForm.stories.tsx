import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { LoginForm } from './LoginForm';

const meta = {
  title: 'Forms/Login form',
  component: LoginForm,
  tags: ['autodocs'],
  args: { onLogin: fn() },
} satisfies Meta<typeof LoginForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

/** Fills both fields and signs in. */
export const SignedIn: Story = {
  play: async ({ args, canvasElement, step }) => {
    const canvas = within(canvasElement);
    await step('Fill in the form', async () => {
      await userEvent.type(canvas.getByLabelText('User name'), 'editor');
      await userEvent.type(canvas.getByLabelText('Password'), 'a password');
    });
    await step('Sign in', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    });
    await expect(canvas.getByRole('status')).toHaveTextContent('Welcome, editor.');
    await expect(args.onLogin).toHaveBeenCalledWith('editor');
  },
};

/** Sends the form without a password, and checks the refusal. */
export const MissingPassword: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText('User name'), 'editor');
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await expect(canvas.getByRole('alert')).toHaveTextContent('Enter your user name and password.');
  },
};
