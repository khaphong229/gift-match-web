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

  it('uses scrollable five-row option menus for months and years', async () => {
    await render(
      <DatePicker id="dob" value="1999-05-23" onChange={vi.fn<(value: string) => void>()} />,
    );

    await page.getByText('23/05/1999').click();

    const monthPicker = page.getByRole('button', { name: 'Chọn tháng' });
    await monthPicker.click();
    await expect.element(monthPicker).toHaveAttribute('aria-expanded', 'true');
    await expect
      .element(page.getByRole('button', { name: 'Tháng 5', exact: true }))
      .toHaveClass(/snap-center/u);
    await monthPicker.click();

    const yearPicker = page.getByRole('button', { name: 'Chọn năm' });
    await yearPicker.click();
    await expect.element(yearPicker).toHaveAttribute('aria-expanded', 'true');
    await expect
      .element(page.getByRole('button', { name: '1999', exact: true }))
      .toHaveClass(/snap-center/u);
  });

  it('clears the value', async () => {
    const onChange = vi.fn<(value: string) => void>();
    await render(<DatePicker id="dob" value="1999-05-23" onChange={onChange} />);

    await page.getByText('23/05/1999').click();
    await page.getByRole('button', { name: 'Xoá', exact: true }).click();

    expect(onChange).toHaveBeenCalledWith('');
  });

  it('disables future days when disableFuture is set', async () => {
    const today = new Date();
    const nextYear = today.getFullYear() + 1;
    await render(
      <DatePicker
        id="dob"
        value=""
        disableFuture
        maxYear={nextYear}
        onChange={vi.fn<(value: string) => void>()}
      />,
    );

    await page.getByText('dd/mm/yyyy').click();
    await page.getByRole('button', { name: 'Chọn năm' }).click();
    await page.getByRole('button', { name: String(nextYear), exact: true }).click();

    await expect
      .element(
        page.getByRole('button', {
          name: `01/${String(today.getMonth() + 1).padStart(2, '0')}/${nextYear}`,
        }),
      )
      .toBeDisabled();
  });
});
