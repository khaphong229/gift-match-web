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
      className={`rounded-lg border border-gray-200 bg-white p-6 shadow-xs ${props.className ?? ''}`}
    >
      <h3 className="text-lg font-semibold text-gray-900">{t('title')}</h3>
      <p className="mt-1 text-sm text-gray-600">{t('description')}</p>

      <div className="my-4 rounded-md bg-gray-50 p-4">
        <p className="text-base font-medium text-gray-800">
          {t('current_value', { count: counter.value })}
        </p>
        {counter.status === 'loading' && (
          <p className="mt-1 text-xs text-blue-600">{t('status_loading')}</p>
        )}
        {counter.status === 'failed' && (
          <p className="mt-1 text-xs text-red-600">{counter.errorMessage ?? t('status_failed')}</p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="rounded-sm bg-gray-200 px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-300 focus:ring-2 focus:ring-gray-400 focus:outline-hidden"
          onClick={() => dispatch(decrement())}
        >
          {t('button_decrement')}
        </button>

        <button
          type="button"
          className="rounded-sm bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 focus:ring-2 focus:ring-blue-400 focus:outline-hidden"
          onClick={() => dispatch(increment())}
        >
          {t('button_increment')}
        </button>

        <button
          type="button"
          disabled={counter.status === 'loading'}
          className="rounded-sm bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-400 focus:outline-hidden disabled:opacity-50"
          onClick={() => {
            void dispatch(incrementAsync(1));
          }}
        >
          {t('button_increment_async')}
        </button>

        <button
          type="button"
          className="rounded-sm border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 focus:ring-2 focus:ring-gray-300 focus:outline-hidden"
          onClick={() => dispatch(reset())}
        >
          {t('button_reset')}
        </button>
      </div>
    </div>
  );
};
