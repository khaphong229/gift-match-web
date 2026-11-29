'use client';

import { useTranslations } from 'next-intl';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { decrement, increment, incrementAsync, reset } from '../slices/counterSlice';

/**
 * Interactive Counter component demonstrating Redux Toolkit state and Axios integration.
 *
 * @param props - Component props.
 * @returns Counter card element with Redux dispatch actions.
 */
export const ReduxCounter = (props: { className?: string }) => {
  const t = useTranslations('ReduxCounter');
  const dispatch = useAppDispatch();
  const counter = useAppSelector((state) => state.counter);

  return (
    <div
      className={`rounded-lg border border-[#ECE6DA] bg-white p-6 shadow-xs ${props.className ?? ''}`}
    >
      <h3 className="text-lg font-semibold text-[#23272D]">{t('title')}</h3>
      <p className="mt-1 text-sm text-[#7D828A]">{t('description')}</p>

      <div className="my-4 rounded-md bg-[#FCF9F2] p-4">
        <p className="text-base font-medium text-[#23272D]">
          {t('current_value', { count: counter.value })}
        </p>
        {counter.status === 'loading' && (
          <p className="mt-1 text-xs text-[#D95D4C]">{t('status_loading')}</p>
        )}
        {counter.status === 'failed' && (
          <p className="mt-1 text-xs text-[#C83E3B]">
            {counter.errorMessage ?? t('status_failed')}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="rounded-sm bg-[#F3EFE6] px-3 py-1.5 text-sm font-medium text-[#23272D] hover:bg-[#ECE6DA] focus:ring-2 focus:ring-[#ECE6DA] focus:outline-hidden"
          onClick={() => dispatch(decrement())}
        >
          {t('button_decrement')}
        </button>

        <button
          type="button"
          className="rounded-sm bg-[#EF6B5B] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#D95D4C] focus:ring-2 focus:ring-[#EF6B5B]/40 focus:outline-hidden"
          onClick={() => dispatch(increment())}
        >
          {t('button_increment')}
        </button>

        <button
          type="button"
          disabled={counter.status === 'loading'}
          className="rounded-sm bg-[#FDE8E1] px-3 py-1.5 text-sm font-medium text-[#D95D4C] hover:bg-[#FAD6CB] focus:ring-2 focus:ring-[#EF6B5B]/30 focus:outline-hidden disabled:opacity-50"
          onClick={() => {
            void dispatch(incrementAsync(1));
          }}
        >
          {t('button_increment_async')}
        </button>

        <button
          type="button"
          className="rounded-sm border border-[#ECE6DA] px-3 py-1.5 text-sm font-medium text-[#23272D] hover:bg-[#FCF9F2] focus:ring-2 focus:ring-[#ECE6DA] focus:outline-hidden"
          onClick={() => dispatch(reset())}
        >
          {t('button_reset')}
        </button>
      </div>
    </div>
  );
};
