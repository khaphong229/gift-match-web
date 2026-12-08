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

  it('shows the item range summary and page numbers with ellipsis when total is provided', async () => {
    const onPageChange = vi.fn<(nextPage: number) => void>();
    await render(
      <AdminPagination
        page={1}
        pageSize={10}
        totalPages={65}
        total={642}
        hasNext
        onPageChange={onPageChange}
      />,
    );

    await expect.element(page.getByText('Hiển thị 1–10 trong 642 mục')).toBeVisible();
    await expect
      .element(page.getByRole('button', { name: 'Trang 1' }))
      .toHaveAttribute('aria-current', 'page');
    await expect.element(page.getByRole('button', { name: 'Trang 2' })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Trang 3' })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Trang 65' })).toBeVisible();

    await page.getByRole('button', { name: 'Trang 3' }).click();
    expect(onPageChange).toHaveBeenCalledWith(3);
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
