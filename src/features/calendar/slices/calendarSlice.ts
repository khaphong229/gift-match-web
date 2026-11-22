import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { isAxiosError } from 'axios';
import { calendarApi } from '../services/calendarApi';
import type {
  CalendarState,
  CalendarDateSelection,
  CalendarType,
  CreateEventPayload,
  ReminderEvent,
  UpdateEventPayload,
} from '../types';

const getErrorMessage = (error: unknown, fallback: string) => {
  if (isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? error.message ?? fallback;
  }
  return error instanceof Error ? error.message : fallback;
};

const today = new Date();
const initialState: CalendarState = {
  events: [],
  upcomingEvents: [],
  selectedMonth: today.getMonth() + 1,
  selectedYear: today.getFullYear(),
  calendarMode: 'SOLAR',
  status: 'idle',
  isModalOpen: false,
  editingEvent: null,
  createDate: null,
  refreshKey: 0,
  errorMessage: null,
};

export const fetchEvents = createAsyncThunk<
  ReminderEvent[],
  { userId?: number; month?: number } | undefined,
  { rejectValue: string }
>('calendar/fetchEvents', async (params, { rejectWithValue }) => {
  try {
    return await calendarApi.getEvents(params);
  } catch (error: unknown) {
    return rejectWithValue(getErrorMessage(error, 'Không thể tải sự kiện'));
  }
});

export const fetchUpcomingEvents = createAsyncThunk<
  ReminderEvent[],
  number | undefined,
  { rejectValue: string }
>('calendar/fetchUpcomingEvents', async (userId, { rejectWithValue }) => {
  try {
    return await calendarApi.getUpcomingEvents(userId);
  } catch (error: unknown) {
    return rejectWithValue(getErrorMessage(error, 'Không thể tải sự kiện sắp tới'));
  }
});

export const createEventThunk = createAsyncThunk<
  ReminderEvent,
  CreateEventPayload,
  { rejectValue: string }
>('calendar/createEvent', async (payload, { rejectWithValue }) => {
  try {
    const res = await calendarApi.create(payload);
    return res;
  } catch (error: unknown) {
    return rejectWithValue(getErrorMessage(error, 'Lỗi khi tạo sự kiện'));
  }
});

export const updateEventThunk = createAsyncThunk<
  ReminderEvent,
  { id: number; payload: UpdateEventPayload },
  { rejectValue: string }
>('calendar/updateEvent', async ({ id, payload }, { rejectWithValue }) => {
  try {
    const res = await calendarApi.update(id, payload);
    return res;
  } catch (error: unknown) {
    return rejectWithValue(getErrorMessage(error, 'Lỗi khi cập nhật sự kiện'));
  }
});

export const deleteEventThunk = createAsyncThunk<number, number, { rejectValue: string }>(
  'calendar/deleteEvent',
  async (id, { rejectWithValue }) => {
    try {
      await calendarApi.remove(id);
      return id;
    } catch (error: unknown) {
      return rejectWithValue(getErrorMessage(error, 'Lỗi khi xoá sự kiện'));
    }
  },
);

const calendarSlice = createSlice({
  name: 'calendar',
  initialState,
  reducers: {
    setCalendarMode(state, action: PayloadAction<CalendarType>) {
      state.calendarMode = action.payload;
    },
    setSelectedMonth(state, action: PayloadAction<number>) {
      state.selectedMonth = action.payload;
    },
    setSelectedYear(state, action: PayloadAction<number>) {
      state.selectedYear = action.payload;
    },
    openCreateModal(state, action: PayloadAction<CalendarDateSelection | undefined>) {
      state.editingEvent = null;
      state.createDate = action.payload ?? null;
      state.isModalOpen = true;
      state.errorMessage = null;
    },
    openEditModal(state, action: PayloadAction<ReminderEvent>) {
      state.editingEvent = action.payload;
      state.createDate = null;
      state.isModalOpen = true;
      state.errorMessage = null;
    },
    clearError(state) {
      state.errorMessage = null;
    },
    closeModal(state) {
      state.isModalOpen = false;
      state.editingEvent = null;
      state.createDate = null;
      state.errorMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchEvents
      .addCase(fetchEvents.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      .addCase(fetchEvents.fulfilled, (state, action) => {
        state.status = 'idle';
        state.events = action.payload;
      })
      .addCase(fetchEvents.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? 'Không thể tải sự kiện';
      })
      // fetchUpcomingEvents
      .addCase(fetchUpcomingEvents.fulfilled, (state, action) => {
        state.upcomingEvents = action.payload;
      })
      .addCase(fetchUpcomingEvents.pending, (state) => {
        state.errorMessage = null;
      })
      .addCase(fetchUpcomingEvents.rejected, (state, action) => {
        state.errorMessage = action.payload ?? 'Không thể tải sự kiện sắp tới';
      })
      // createEventThunk
      .addCase(createEventThunk.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      .addCase(createEventThunk.fulfilled, (state, action) => {
        state.status = 'idle';
        state.events.push(action.payload);
        state.upcomingEvents.push(action.payload);
        state.refreshKey += 1;
        state.isModalOpen = false;
      })
      .addCase(createEventThunk.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? 'Không thể tạo sự kiện';
      })
      // updateEventThunk
      .addCase(updateEventThunk.fulfilled, (state, action) => {
        state.status = 'idle';
        const idx = state.events.findIndex((e) => e.id === action.payload.id);
        if (idx !== -1) {
          state.events[idx] = action.payload;
        }
        const upIdx = state.upcomingEvents.findIndex((e) => e.id === action.payload.id);
        if (upIdx !== -1) {
          state.upcomingEvents[upIdx] = action.payload;
        }
        state.refreshKey += 1;
        state.isModalOpen = false;
      })
      .addCase(updateEventThunk.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      .addCase(updateEventThunk.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? 'Không thể cập nhật sự kiện';
      })
      // deleteEventThunk
      .addCase(deleteEventThunk.pending, (state) => {
        state.errorMessage = null;
      })
      .addCase(deleteEventThunk.fulfilled, (state, action) => {
        state.status = 'idle';
        state.events = state.events.filter((e) => e.id !== action.payload);
        state.upcomingEvents = state.upcomingEvents.filter((e) => e.id !== action.payload);
        state.refreshKey += 1;
      })
      .addCase(deleteEventThunk.rejected, (state, action) => {
        state.errorMessage = action.payload ?? 'Không thể xoá sự kiện';
      });
  },
});

export const {
  setCalendarMode,
  setSelectedMonth,
  setSelectedYear,
  openCreateModal,
  openEditModal,
  clearError,
  closeModal,
} = calendarSlice.actions;

export const calendarReducer = calendarSlice.reducer;
