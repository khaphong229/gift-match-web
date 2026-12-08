import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { DatePicker } from './DatePicker';

describe(DatePicker, () => {
  it('shows the selected date in dd/mm/yyyy format', async () => {
    await render(
      <DatePicker id="dob" value="1999-05-23" onChange={vi.fn<(value: string) => void>()} />,
    );

    await expect.element(page.getByText('23/05/1999')).toBeVisible();
  });

  it('selects a day from the calendar', async () => {
    const onChange = vi.fn<(value: string) => void>();
    await render(<DatePicker id="dob" value="1999-05-23" onChange={onChange} />);

    await page.getByText('23/05/1999').click();
    await page.getByRole('button', { name: '10/05/1999' }).click();

    expect(onChange).toHaveBeenCalledWith('1999-05-10');
  });

  it('moves to the next month', async () => {
    await render(
      <DatePicker id="dob" value="1999-05-23" onChange={vi.fn<(value: string) => void>()} />,
    );

    await page.getByText('23/05/1999').click();
    await page.getByRole('button', { name: 'Tháng sau' }).click();

    await expect.element(page.getByRole('button', { name: '01/06/1999' })).toBeVisible();
  });

  it('shows the displayed month and year without month or year selectors', async () => {
    await render(
      <DatePicker id="dob" value="1999-05-23" onChange={vi.fn<(value: string) => void>()} />,
    );

    await page.getByText('23/05/1999').click();

    await expect.element(page.getByText('Tháng 5, 1999')).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Chọn tháng' })).not.toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: 'Chọn năm' })).not.toBeInTheDocument();
  });

  it('clears the value', async () => {
    const onChange = vi.fn<(value: string) => void>();
    await render(<DatePicker id="dob" value="1999-05-23" onChange={onChange} />);

    await page.getByText('23/05/1999').click();
    await page.getByRole('button', { name: 'Xoá', exact: true }).click();

    expect(onChange).toHaveBeenCalledWith('');
  });

  it('disables future days when disableFuture is set', async () => {
    const futureYear = new Date().getFullYear() + 1;
    await render(
      <DatePicker
        id="dob"
        value={`${futureYear}-01-01`}
        disableFuture
        maxYear={futureYear}
        onChange={vi.fn<(value: string) => void>()}
      />,
    );

    await page.getByText(`01/01/${futureYear}`).click();
    await expect
      .element(page.getByRole('button', { name: `01/01/${futureYear}` }).nth(1))
      .toBeDisabled();
  });
});
