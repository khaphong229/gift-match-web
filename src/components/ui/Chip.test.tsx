import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { Chip } from './Chip';

describe(Chip, () => {
  it('renders a pressed toggle button when clickable', async () => {
    const onClick = vi.fn<() => void>();

    await render(
      <Chip isSelected onClick={onClick}>
        Sinh nhật
      </Chip>,
    );

    const button = page.getByRole('button', { name: 'Sinh nhật' });
    await expect.element(button).toHaveAttribute('aria-pressed', 'true');
    await expect.element(button).toHaveClass('bg-gm-primary-soft');
    await expect.element(button).toHaveClass('border-gm-primary');
    await expect.element(button).toHaveClass('text-gm-primary-ink');

    await button.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('renders static text without a button when no click handler is given', async () => {
    await render(<Chip tone="amber">Bán chạy</Chip>);

    await expect.element(page.getByText('Bán chạy')).toBeVisible();
    await expect.element(page.getByRole('button')).not.toBeInTheDocument();
  });
});
