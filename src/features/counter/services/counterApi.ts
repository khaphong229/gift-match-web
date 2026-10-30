import { axiosClient } from '@/libs/AxiosClient';
import type { CounterApiResponse } from '../types';

/**
 * Service to interact with the counter backend API using Axios.
 */
export const counterApi = {
  /**
   * Increments the counter by the given value.
   *
   * @param increment - Amount to add to current count.
   * @returns Response containing updated count.
   */
  async increment(increment: number): Promise<CounterApiResponse> {
    const response = await axiosClient.put<CounterApiResponse>('/counter', {
      increment,
    });
    return response.data;
  },
};
