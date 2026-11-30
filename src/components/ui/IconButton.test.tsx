import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { IconButton } from './IconButton';

describe(IconButton, () => {
  it('renders an icon-only button with aria-label and fires onClick', async () => {
    const onClick = vi.fn<() => void>();

    await render(<IconButton icon="edit" label="Chỉnh sửa" variant="primary" onClick={onClick} />);

    const button = page.getByRole('button', { name: 'Chỉnh sửa' });
    await expect.element(button).toBeVisible();
    await expect.element(button).toHaveTextContent('');

    await button.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('shows a tooltip on hover and hides it on unhover', async () => {
    await render(
      <div>
        <IconButton icon="trash" label="Xóa" variant="danger" onClick={vi.fn<() => void>()} />
        <button type="button">Outside target</button>
      </div>,
    );

    const button = page.getByRole('button', { name: 'Xóa' });
    await button.hover();

    const tooltip = page.getByRole('tooltip');
    await expect.element(tooltip).toBeVisible();
    await expect.element(tooltip).toHaveTextContent('Xóa');

    await page.getByRole('button', { name: 'Outside target' }).hover();
    await expect.element(page.getByRole('tooltip')).not.toBeInTheDocument();
  });

  it('renders an accessible external link when href is provided', async () => {
    await render(
      <IconButton
        icon="file-text"
        label="Hóa đơn"
        variant="primary"
        href="https://example.com/invoice/1"
        target="_blank"
      />,
    );

    const link = page.getByRole('link', { name: 'Hóa đơn' });
    await expect.element(link).toHaveAttribute('href', 'https://example.com/invoice/1');
    await expect.element(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
