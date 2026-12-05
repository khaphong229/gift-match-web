/**
 * Redux Slice cho feature Recipient (Người Nhận Quà).
 *
 * Quản lý toàn bộ trạng thái client-side của danh sách người nhận:
 * - Tải danh sách (fetchRecipients)
 * - Tạo mới (createRecipient)
 * - Xóa (deleteRecipient)
 * - Chọn/bỏ chọn người nhận (selectRecipient / clearSelection)
 */

import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { ApiError } from '@/libs/AxiosClient';
import { recipientApi } from '../services/recipientApi';
import type {
  CreateRecipientPayload,
  Recipient,
  RecipientRequestError,
  RecipientState,
} from '../types';

// ─────────────────────────────────────────
// Initial State
// ─────────────────────────────────────────

const initialState: RecipientState = {
  items: [],
  selectedId: null,
  status: 'idle',
  errorMessage: null,
};

/**
 * Chuyển lỗi gọi API thành lỗi có `errorCode` và `details` để UI xử lý theo từng mã lỗi.
 *
 * @param error - Lỗi bắt được khi gọi API.
 * @param fallback - Thông báo dùng khi lỗi không có message.
 * @returns Lỗi đã chuẩn hóa cho `rejectWithValue`.
 */
const toRequestError = (error: unknown, fallback: string): RecipientRequestError => {
  if (error instanceof ApiError) {
    return { message: error.message || fallback, code: error.code, details: error.details };
  }
  return { message: error instanceof Error && error.message ? error.message : fallback };
};

type RejectConfig = { rejectValue: RecipientRequestError };

// ─────────────────────────────────────────
// Async Thunks
// ─────────────────────────────────────────

/**
 * Tải toàn bộ danh sách người nhận từ API.
 * Dispatch khi component mount hoặc cần refresh.
 */
export const fetchRecipients = createAsyncThunk<Recipient[], undefined, RejectConfig>(
  'recipient/fetchRecipients',
  async (_arg, { rejectWithValue }) => {
    try {
      const data = await recipientApi.getAll();
      return data;
    } catch (error) {
      return rejectWithValue(toRequestError(error, 'Không thể tải danh sách người nhận'));
    }
  },
);

/**
 * Tạo người nhận mới và thêm vào danh sách.
 *
 * @param payload - Dữ liệu form từ RecipientForm.
 */
export const createRecipient = createAsyncThunk<Recipient, CreateRecipientPayload, RejectConfig>(
  'recipient/createRecipient',
  async (payload, { rejectWithValue }) => {
    try {
      const data = await recipientApi.create(payload);
      return data;
    } catch (error) {
      return rejectWithValue(toRequestError(error, 'Không thể tạo người nhận'));
    }
  },
);

/**
 * Xóa người nhận theo ID khỏi server và local state.
 *
 * @param id - ID người nhận cần xóa.
 */
export const deleteRecipient = createAsyncThunk<string, string, RejectConfig>(
  'recipient/deleteRecipient',
  async (id, { rejectWithValue }) => {
    try {
      await recipientApi.remove(id);
      // Trả về id để slice biết cần xóa item nào khỏi danh sách
      return id;
    } catch (error) {
      return rejectWithValue(toRequestError(error, 'Không thể xóa người nhận'));
    }
  },
);

// ─────────────────────────────────────────
// Slice
// ─────────────────────────────────────────

const recipientSlice = createSlice({
  name: 'recipient',
  initialState,
  reducers: {
    /**
     * Chọn một người nhận để xem chi tiết hoặc thao tác.
     *
     * @param state - Redux state hiện tại.
     * @param action - Payload là ID người nhận.
     */
    selectRecipient: (state, action: { payload: string }) => {
      state.selectedId = action.payload;
    },

    /**
     * Bỏ chọn người nhận hiện tại.
     *
     * @param state - Redux state hiện tại của recipient.
     */
    clearSelection: (state: RecipientState) => {
      state.selectedId = null;
    },
  },
  extraReducers: (builder) => {
    // ── fetchRecipients ────────────────────
    builder
      .addCase(fetchRecipients.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      .addCase(fetchRecipients.fulfilled, (state, action) => {
        state.status = 'idle';
        state.items = action.payload ?? [];
      })
      .addCase(fetchRecipients.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage =
          action.payload?.message ?? action.error.message ?? 'Lỗi không xác định';
        state.items ??= [];
      });

    // ── createRecipient ────────────────────
    builder
      .addCase(createRecipient.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      .addCase(createRecipient.fulfilled, (state, action) => {
        state.status = 'idle';
        // Thêm người nhận mới vào đầu danh sách
        state.items = [action.payload, ...(state.items ?? [])];
      })
      .addCase(createRecipient.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage =
          action.payload?.message ?? action.error.message ?? 'Lỗi không xác định';
      });

    // ── deleteRecipient ────────────────────
    builder
      .addCase(deleteRecipient.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      .addCase(deleteRecipient.fulfilled, (state, action) => {
        state.status = 'idle';
        // Lọc bỏ item có id vừa xóa
        state.items = (state.items ?? []).filter((item) => item.id !== action.payload);
        // Bỏ chọn nếu item bị xóa đang được chọn
        if (String(state.selectedId) === action.payload) {
          state.selectedId = null;
        }
      })
      .addCase(deleteRecipient.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage =
          action.payload?.message ?? action.error.message ?? 'Lỗi không xác định';
      });
  },
});

export const { selectRecipient, clearSelection } = recipientSlice.actions;
export const recipientReducer = recipientSlice.reducer;
