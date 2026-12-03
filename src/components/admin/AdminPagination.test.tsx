import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { AdminPagination } from './AdminPagination';

describe(AdminPagination, () => {
  it('disables previous on the first page and next on the last page', async () => {
    await render(
      <AdminPagination
        page={1}
        hasNext={false}
        onPageChange={vi.fn<(nextPage: number) => void>()}
      />,
    );

    await expect.element(page.getByRole('button', { name: 'Trang trước' })).toBeDisabled();
    await expect.element(page.getByRole('button', { name: 'Trang sau' })).toBeDisabled();
  });

  it('shows the total summary when total is provided', async () => {
    await render(
      <AdminPagination
        page={2}
        totalPages={5}
        total={48}
        hasNext
        onPageChange={vi.fn<(nextPage: number) => void>()}
      />,
    );

    await expect.element(page.getByText('Trang 2/5 · Tổng 48 bản ghi')).toBeVisible();
  });

  it('calls onPageChange with the next page', async () => {
    const onPageChange = vi.fn<(nextPage: number) => void>();
    await render(<AdminPagination page={2} hasNext onPageChange={onPageChange} />);

    await page.getByRole('button', { name: 'Trang sau' }).click();
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('changes the page size', async () => {
    const onPageSizeChange = vi.fn<(nextPageSize: number) => void>();
    await render(
      <AdminPagination
        page={1}
        hasNext
        pageSize={10}
        onPageChange={vi.fn<(nextPage: number) => void>()}
        onPageSizeChange={onPageSizeChange}
      />,
    );

    await page.getByRole('button', { name: 'Số dòng mỗi trang' }).click();
    await page.getByRole('button', { name: '20 / trang' }).click();
    expect(onPageSizeChange).toHaveBeenCalledWith(20);
  });
});
