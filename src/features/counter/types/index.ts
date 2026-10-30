/**
 * State shape for the counter feature.
 */
export type CounterState = {
  value: number;
  status: 'idle' | 'loading' | 'failed';
  errorMessage: string | null;
};

/**
 * Payload response from counter increment API.
 */
export type CounterApiResponse = {
  count: number;
};
