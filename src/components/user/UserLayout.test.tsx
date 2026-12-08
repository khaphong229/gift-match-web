import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { Button } from '@/components/ui';
import { makeStore } from '@/stores/store';
import { UserHeader } from './UserHeader';
import { UserPageContainer } from './UserPageContainer';
import { UserPageHeader } from './UserPageHeader';

vi.mock(import('next/navigation'), async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    usePathname: () => '/trang-chu',
    useRouter: () => ({
      bfcacheId: '',
      push: vi.fn<() => void>(),
      replace: vi.fn<() => void>(),
      back: vi.fn<() => void>(),
      forward: vi.fn<() => void>(),
      refresh: vi.fn<() => void>(),
      prefetch: vi.fn<() => void>(),
    }),
  };
});

describe(UserPageContainer, () => {
  it('aligns header and main container horizontal edges and renders page header actions', async () => {
    await render(
      <Provider store={makeStore()}>
        <div className="min-h-screen bg-gm-canvas">
          <UserHeader />
          <main>
            <UserPageContainer>
              <UserPageHeader
                title="Trang kiểm thử bố cục"
                description="Mô tả ngắn dưới tiêu đề trang."
                actions={<Button variant="primary">Hành động chính</Button>}
              />
            </UserPageContainer>
          </main>
        </div>
      </Provider>,
    );

    await expect
      .element(page.getByRole('heading', { level: 1, name: 'Trang kiểm thử bố cục' }))
      .toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Hành động chính' })).toBeVisible();

    const headerEl = document.querySelector('header');
    const containerEl = document.querySelector('[data-slot="user-page-container"]');
    const headerRect = headerEl?.getBoundingClientRect();
    const containerRect = containerEl?.getBoundingClientRect();

    expect(headerRect).toBeDefined();
    expect(containerRect).toBeDefined();
    expect(Math.round(headerRect?.left ?? -1)).toBe(Math.round(containerRect?.left ?? -2));
    expect(Math.round(headerRect?.right ?? -1)).toBe(Math.round(containerRect?.right ?? -2));
  });
});
