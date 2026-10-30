import { describe, expect, it } from 'vitest';
import { counterReducer, decrement, increment, reset } from './counterSlice';

describe('counterSlice', () => {
  describe('reducers', () => {
    it('increments value by one', () => {
      const state = counterReducer({ value: 0, status: 'idle', errorMessage: null }, increment());
      expect(state.value).toBe(1);
    });

    it('decrements value by one', () => {
      const state = counterReducer({ value: 5, status: 'idle', errorMessage: null }, decrement());
      expect(state.value).toBe(4);
    });

    it('resets state to initial values', () => {
      const state = counterReducer({ value: 5, status: 'failed', errorMessage: 'Error' }, reset());
      expect(state.value).toBe(0);
      expect(state.status).toBe('idle');
      expect(state.errorMessage).toBeNull();
    });
  });
});
