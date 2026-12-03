import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import type { AdminTableColumn } from './AdminTable';
import { AdminTable } from './AdminTable';

type Row = { id: number; name: string };

const COLUMNS: AdminTableColumn<Row>[] = [
  { key: 'id', header: 'ID', render: (row) => `#${row.id}` },
  { key: 'name', header: 'Tên', render: (row) => row.name },
];

const ROWS: Row[] = [
  { id: 1, name: 'Voucher A' },
  { id: 2, name: 'Voucher B' },
];

describe(AdminTable, () => {
  it('renders headers and rows', async () => {
    await render(<AdminTable columns={COLUMNS} rows={ROWS} getRowKey={(row) => row.id} />);

    await expect.element(page.getByRole('columnheader', { name: 'Tên' })).toBeVisible();
    await expect.element(page.getByText('Voucher A')).toBeVisible();
    await expect.element(page.getByText('#2')).toBeVisible();
  });

  it('renders skeleton rows while loading', async () => {
    await render(
      <AdminTable
        columns={COLUMNS}
        rows={[]}
        getRowKey={(row) => row.id}
        isLoading
        loadingRowCount={3}
      />,
    );

    expect(document.querySelectorAll('tbody tr')).toHaveLength(3);
  });

  it('shows the empty state with an action', async () => {
    const onEmptyAction = vi.fn<() => void>();
    await render(
      <AdminTable
        columns={COLUMNS}
        rows={[]}
        getRowKey={(row) => row.id}
        emptyTitle="Không có voucher"
        emptyActionLabel="Đặt lại bộ lọc"
        onEmptyAction={onEmptyAction}
      />,
    );

    await expect.element(page.getByText('Không có voucher')).toBeVisible();
    await page.getByRole('button', { name: 'Đặt lại bộ lọc' }).click();
    expect(onEmptyAction).toHaveBeenCalledOnce();
  });

  it('calls onRowClick with the clicked row', async () => {
    const onRowClick = vi.fn<(row: Row) => void>();
    await render(
      <AdminTable
        columns={COLUMNS}
        rows={ROWS}
        getRowKey={(row) => row.id}
        onRowClick={onRowClick}
      />,
    );

    await page.getByText('Voucher B').click();
    expect(onRowClick).toHaveBeenCalledWith(ROWS[1]);
  });
});
