import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { BackButton } from './BackButton';

const backMock = vi.fn<() => void>();
const pushMock = vi.fn<(href: string) => void>();

vi.mock(import('next/navigation'), () => ({
  useRouter: () => ({
    back: backMock,
    push: pushMock,
    replace: vi.fn<(href: string) => void>(),
    refresh: vi.fn<() => void>(),
    forward: vi.fn<() => void>(),
    prefetch: vi.fn<(href: string) => void>(),
    bfcacheId: 'test-bfcache',
  }),
}));

describe('BackButton component', () => {
  beforeEach(() => {
    backMock.mockClear();
    pushMock.mockClear();
  });

  describe('Click routing behavior', () => {
    it('calls custom onClick callback when provided', async () => {
      const onClick = vi.fn<() => void>();

      await render(
        <BackButton fallbackHref="/vi-gift-coin" label="Quay lại ví" onClick={onClick} />,
      );

      await page.getByRole('button', { name: 'Quay lại ví' }).click();

      expect(onClick).toHaveBeenCalledOnce();
      expect(backMock).not.toHaveBeenCalled();
      expect(pushMock).not.toHaveBeenCalled();
    });

    it('navigates back when browser history contains previous entries', async () => {
      const lengthSpy = vi.spyOn(window.history, 'length', 'get').mockReturnValue(3);

      await render(<BackButton fallbackHref="/goi-cao-cap" label="Quay lại gói cước" />);

      await page.getByRole('button', { name: 'Quay lại gói cước' }).click();

      expect(backMock).toHaveBeenCalledOnce();
      expect(pushMock).not.toHaveBeenCalled();
      lengthSpy.mockRestore();
    });

    it('pushes fallbackHref when opened directly without browser history', async () => {
      const lengthSpy = vi.spyOn(window.history, 'length', 'get').mockReturnValue(1);

      await render(<BackButton fallbackHref="/goi-cao-cap" label="Quay lại gói cước" />);

      await page.getByRole('button', { name: 'Quay lại gói cước' }).click();

      expect(pushMock).toHaveBeenCalledWith('/goi-cao-cap');
      expect(backMock).not.toHaveBeenCalled();
      lengthSpy.mockRestore();
    });
  });
});
