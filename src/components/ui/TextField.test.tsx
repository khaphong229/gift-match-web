import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { TextField } from './TextField';

describe(TextField, () => {
  it('links the label and helper text to the input', async () => {
    await render(<TextField id="email" label="Email" helperText="Dùng email đăng nhập" />);

    const input = page.getByLabelText('Email');
    await expect.element(input).toBeVisible();
    await expect.element(input).toHaveAttribute('aria-invalid', 'false');
    await expect.element(input).toHaveAccessibleDescription('Dùng email đăng nhập');
  });

  it('shows the error in place of the helper text', async () => {
    await render(
      <TextField
        id="email"
        label="Email"
        helperText="Dùng email đăng nhập"
        error="Email không hợp lệ"
      />,
    );

    const input = page.getByLabelText('Email');
    await expect.element(input).toHaveAttribute('aria-invalid', 'true');
    await expect.element(input).toHaveAccessibleDescription('Email không hợp lệ');
    await expect.element(page.getByText('Dùng email đăng nhập')).not.toBeInTheDocument();
  });
});
