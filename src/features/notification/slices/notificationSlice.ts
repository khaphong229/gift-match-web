/**
 * Redux Slice cho module M06: Trung tâm thông báo & Cài đặt thông báo.
 */

import type { PayloadAction } from '@reduxjs/toolkit';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { notificationApi } from '../services/notificationApi';
import type {
  NotificationCategory,
  NotificationItem,
  NotificationSettings,
  NotificationState,
} from '../types';

export const initialNotificationSettings: NotificationSettings = {
  accountSecurity: true,
  criticalTransactions: true,
  remindEvent7Days: true,
  remindEvent3Days: true,
  remindEvent1Day: true,
  remindEventSameDay: true,
  giftRecommendations: true,
  priceDropAlerts: true,
  promotionsAndVouchers: false,
  dailyCheckinReminder: true,
  luckySpinReminder: true,
  channelWebPush: true,
  channelEmail: true,
  channelInApp: true,
};

const initialState: NotificationState = {
  items: [],
  total: 0,
  unreadCount: 0,
  selectedCategory: 'ALL',
  settings: initialNotificationSettings,
  status: 'idle',
  settingsStatus: 'idle',
  errorMessage: null,
  isSettingsModalOpen: false,
};

const extractNotificationError = (error: unknown, fallback: string): string => {
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string' &&
    error.message.length > 0
  ) {
    return error.message;
  }
  return fallback;
};

export const fetchNotifications = createAsyncThunk<
  { items: NotificationItem[]; total: number; unreadCount: number },
  { userId?: number; category?: NotificationCategory } | undefined,
  { rejectValue: string }
>('notification/fetchNotifications', async (params, { rejectWithValue }) => {
  try {
    const res = await notificationApi.getNotifications(params);
    return res;
  } catch (error) {
    return rejectWithValue(extractNotificationError(error, 'Không thể tải danh sách thông báo.'));
  }
});

export const markAsReadThunk = createAsyncThunk<NotificationItem, number, { rejectValue: string }>(
  'notification/markAsRead',
  async (id, { rejectWithValue }) => {
    try {
      const res = await notificationApi.markAsRead(id);
      return res;
    } catch (error) {
      return rejectWithValue(extractNotificationError(error, 'Không thể đánh dấu đã đọc.'));
    }
  },
);

export const markAllAsReadThunk = createAsyncThunk<
  { success: boolean },
  undefined,
  { rejectValue: string }
>('notification/markAllAsRead', async (_, { rejectWithValue }) => {
  try {
    const res = await notificationApi.markAllAsRead();
    return res;
  } catch (error) {
    return rejectWithValue(extractNotificationError(error, 'Không thể đánh dấu đã đọc tất cả.'));
  }
});

export const deleteNotificationThunk = createAsyncThunk<number, number, { rejectValue: string }>(
  'notification/deleteNotification',
  async (id, { rejectWithValue }) => {
    try {
      await notificationApi.deleteNotification(id);
      return id;
    } catch (error) {
      return rejectWithValue(extractNotificationError(error, 'Không thể xóa thông báo.'));
    }
  },
);

export const fetchNotificationSettings = createAsyncThunk<
  NotificationSettings,
  undefined,
  { rejectValue: string }
>('notification/fetchSettings', async (_, { rejectWithValue }) => {
  try {
    const res = await notificationApi.getSettings();
    return res;
  } catch (error) {
    return rejectWithValue(extractNotificationError(error, 'Không thể tải cài đặt thông báo.'));
  }
});

export const updateNotificationSettingsThunk = createAsyncThunk<
  NotificationSettings,
  Partial<NotificationSettings>,
  { rejectValue: string }
>('notification/updateSettings', async (payload, { rejectWithValue }) => {
  try {
    const res = await notificationApi.updateSettings(payload);
    return res;
  } catch (error) {
    return rejectWithValue(extractNotificationError(error, 'Không thể lưu cài đặt thông báo.'));
  }
});

export const notificationSlice = createSlice({
  name: 'notification',
  initialState,
  reducers: {
    setCategoryFilter: (state, action: PayloadAction<NotificationCategory>) => {
      state.selectedCategory = action.payload;
    },
    openSettingsModal: (state) => {
      state.isSettingsModalOpen = true;
    },
    closeSettingsModal: (state) => {
      state.isSettingsModalOpen = false;
    },
    clearNotificationError: (state) => {
      state.errorMessage = null;
    },
  },
  extraReducers: (builder) => {
    // fetchNotifications
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.items;
        state.total = action.payload.total;
        state.unreadCount = action.payload.unreadCount;
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? action.error.message ?? null;
      });

    // markAsReadThunk
    builder.addCase(markAsReadThunk.fulfilled, (state, action) => {
      const item = state.items.find((n) => n.id === action.payload.id);
      if (item && !item.isRead) {
        item.isRead = true;
        item.readAt = action.payload.readAt;
        state.unreadCount = Math.max(0, state.unreadCount - 1);
      }
    });

    // markAllAsReadThunk
    builder.addCase(markAllAsReadThunk.fulfilled, (state) => {
      for (const item of state.items) {
        item.isRead = true;
      }
      state.unreadCount = 0;
    });

    // deleteNotificationThunk
    builder.addCase(deleteNotificationThunk.fulfilled, (state, action) => {
      const deleted = state.items.find((n) => n.id === action.payload);
      if (deleted && !deleted.isRead) {
        state.unreadCount = Math.max(0, state.unreadCount - 1);
      }
      state.items = state.items.filter((n) => n.id !== action.payload);
      state.total = Math.max(0, state.total - 1);
    });

    // fetchNotificationSettings
    builder
      .addCase(fetchNotificationSettings.pending, (state) => {
        state.settingsStatus = 'loading';
      })
      .addCase(fetchNotificationSettings.fulfilled, (state, action) => {
        state.settingsStatus = 'succeeded';
        state.settings = action.payload;
      })
      .addCase(fetchNotificationSettings.rejected, (state) => {
        state.settingsStatus = 'failed';
      });

    // updateNotificationSettingsThunk
    builder.addCase(updateNotificationSettingsThunk.fulfilled, (state, action) => {
      state.settings = action.payload;
    });
  },
});

export const { setCategoryFilter, openSettingsModal, closeSettingsModal, clearNotificationError } =
  notificationSlice.actions;

export const notificationReducer = notificationSlice.reducer;
