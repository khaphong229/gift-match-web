/* oxlint-disable promise/prefer-await-to-callbacks */
import type { AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { create } from 'axios';
import { Env } from './Env';

/**
 * Normalizes an unknown rejection reason into an Error object.
 *
 * @param error - Caught rejection reason.
 * @returns Error instance.
 */
const toError = (error: unknown): Error => {
  if (error instanceof Error) {
    return error;
  }
  return new Error(typeof error === 'string' ? error : 'Network or server error');
};

/**
 * Creates and configures the centralized Axios HTTP client instance.
 *
 * @returns Configured Axios client instance.
 */
const createAxiosClient = (): AxiosInstance => {
  const instance = create({
    baseURL: Env.NEXT_PUBLIC_APP_URL ? `${Env.NEXT_PUBLIC_APP_URL}/api` : '/api',
    timeout: 15_000,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  });

  instance.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => config,
    (error: unknown) => {
      throw toError(error);
    },
  );

  instance.interceptors.response.use(
    (response: AxiosResponse) => response,
    (error: unknown) => {
      throw toError(error);
    },
  );

  return instance;
};

export const axiosClient = createAxiosClient();
