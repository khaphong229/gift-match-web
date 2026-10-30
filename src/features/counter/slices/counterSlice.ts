import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { counterApi } from '../services/counterApi';
import type { CounterState } from '../types';

const initialState: CounterState = {
  value: 0,
  status: 'idle',
  errorMessage: null,
};

/**
 * Async thunk to increment counter via backend API with Axios.
 */
export const incrementAsync = createAsyncThunk<number, number, { rejectValue: string }>(
  'counter/incrementAsync',
  async (amount: number, { rejectWithValue }) => {
    try {
      const data = await counterApi.increment(amount);
      return data.count;
    } catch (error) {
      if (error instanceof Error) {
        return rejectWithValue(error.message);
      }
      return rejectWithValue('An unexpected error occurred');
    }
  },
);

const counterSlice = createSlice({
  name: 'counter',
  initialState,
  reducers: {
    increment: (state) => {
      state.value += 1;
    },
    decrement: (state) => {
      state.value -= 1;
    },
    reset: (state) => {
      state.value = 0;
      state.status = 'idle';
      state.errorMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(incrementAsync.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      .addCase(incrementAsync.fulfilled, (state, action) => {
        state.status = 'idle';
        state.value = action.payload;
      })
      .addCase(incrementAsync.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage =
          action.payload ?? action.error.message ?? 'Failed to increment counter';
      });
  },
});

export const { increment, decrement, reset } = counterSlice.actions;
export const counterReducer = counterSlice.reducer;
