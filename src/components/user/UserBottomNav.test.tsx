import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { UserBottomNav } from './UserBottomNav';

vi.mock(import('next/navigation'), () => ({
  usePathname: () => '/vi-xu',
}));

describe(UserBottomNav, () => {
  it('renders a balanced 5-column bottom grid with aligned tab links and shared label baseline classes', async () => {
    await page.viewport(390, 844);
    await render(<UserBottomNav />);

    const nav = page.getByRole('navigation', { name: 'Mobile Navigation' });
    await expect.element(nav).toBeVisible();
    await expect.element(nav).toHaveClass('grid', 'grid-cols-5', 'items-end');

    const links = [...document.querySelectorAll('nav[aria-label="Mobile Navigation"] a')];
    expect(links).toHaveLength(5);

    const allAlignedBottom = links.every(
      (link) =>
        link.classList.contains('justify-end') &&
        link.classList.contains('py-1') &&
        link.classList.contains('leading-4'),
    );
    expect(allAlignedBottom).toBeTruthy();
  });

  it('uses unified monochrome line icons across all 5 tabs and marks the active route', async () => {
    await page.viewport(390, 844);
    await render(<UserBottomNav />);

    const svgs = [...document.querySelectorAll('nav[aria-label="Mobile Navigation"] svg')];
    expect(svgs).toHaveLength(5);

    const allMonochromeStroke = svgs.every(
      (svg) => svg.getAttribute('stroke') === 'currentColor' && svg.getAttribute('fill') === 'none',
    );
    expect(allMonochromeStroke).toBeTruthy();

    const activeCoinLink = page.getByRole('link', { name: 'Ví xu' });
    await expect.element(activeCoinLink).toHaveAttribute('aria-current', 'page');
    await expect.element(activeCoinLink).toHaveClass('text-gm-primary');
  });
});
