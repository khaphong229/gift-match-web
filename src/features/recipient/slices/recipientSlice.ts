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
import { recipientApi } from '../services/recipientApi';
import type { Recipient, RecipientState, CreateRecipientPayload } from '../types';

// ─────────────────────────────────────────
// Initial State
// ─────────────────────────────────────────

const initialState: RecipientState = {
  items: [],
  selectedId: null,
  status: 'idle',
  errorMessage: null,
};

// ─────────────────────────────────────────
// Async Thunks
// ─────────────────────────────────────────

/**
 * Tải toàn bộ danh sách người nhận từ API.
 * Dispatch khi component mount hoặc cần refresh.
 */
export const fetchRecipients = createAsyncThunk<Recipient[], undefined, { rejectValue: string }>(
  'recipient/fetchRecipients',
  async (_arg, { rejectWithValue }) => {
    try {
      const data = await recipientApi.getAll();
      let rawList: unknown[] = [];
      if (Array.isArray(data)) {
        rawList = data;
      } else if (
        data &&
        typeof data === 'object' &&
        'data' in data &&
        Array.isArray((data as { data: unknown[] }).data)
      ) {
        rawList = (data as { data: unknown[] }).data;
      }

      return rawList.map((item: unknown) => {
        const r = item as Record<string, unknown>;
        return {
          id: String(r.id),
          userId: typeof r.userId === 'number' ? r.userId : undefined,
          name: typeof r.name === 'string' ? r.name : '',
          relationship: typeof r.relationship === 'string' ? r.relationship.toLowerCase() : 'other',
          birthday: typeof r.birthday === 'string' ? r.birthday : undefined,
          notes: typeof r.notes === 'string' ? r.notes : undefined,
          gender: typeof r.gender === 'string' ? r.gender : undefined,
          ageGroup: typeof r.ageGroup === 'string' ? r.ageGroup : undefined,
          interestSlugs: Array.isArray(r.interestSlugs) ? (r.interestSlugs as string[]) : [],
          avoidSlugs: Array.isArray(r.avoidSlugs) ? (r.avoidSlugs as string[]) : [],
          budgetMin: typeof r.budgetMin === 'number' ? r.budgetMin : undefined,
          budgetMax: typeof r.budgetMax === 'number' ? r.budgetMax : undefined,
          completenessScore:
            typeof r.completenessScore === 'number' ? r.completenessScore : undefined,
          createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date().toISOString(),
          updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : new Date().toISOString(),
        };
      });
    } catch (error) {
      // Chuẩn hóa lỗi thành string để lưu vào state
      if (error instanceof Error) {
        return rejectWithValue(error.message);
      }
      return rejectWithValue('Không thể tải danh sách người nhận');
    }
  },
);

/**
 * Tạo người nhận mới và thêm vào danh sách.
 *
 * @param payload - Dữ liệu form từ RecipientForm.
 */
export const createRecipient = createAsyncThunk<
  Recipient,
  CreateRecipientPayload,
  { rejectValue: string }
>('recipient/createRecipient', async (payload, { rejectWithValue }) => {
  try {
    const res = await recipientApi.create(payload);
    const item = (
      res && typeof res === 'object' && 'data' in res && (res as { data: unknown }).data
        ? (res as { data: unknown }).data
        : res
    ) as Record<string, unknown>;

    return {
      id: String(item.id ?? Date.now()),
      userId: typeof item.userId === 'number' ? item.userId : undefined,
      name: typeof item.name === 'string' ? item.name : payload.name,
      relationship:
        typeof item.relationship === 'string'
          ? item.relationship.toLowerCase()
          : payload.relationship.toLowerCase(),
      birthday: typeof item.birthday === 'string' ? item.birthday : payload.birthday,
      notes: typeof item.notes === 'string' ? item.notes : payload.notes,
      gender: typeof item.gender === 'string' ? item.gender : undefined,
      ageGroup: typeof item.ageGroup === 'string' ? item.ageGroup : undefined,
      interestSlugs: Array.isArray(item.interestSlugs) ? (item.interestSlugs as string[]) : [],
      avoidSlugs: Array.isArray(item.avoidSlugs) ? (item.avoidSlugs as string[]) : [],
      budgetMin: typeof item.budgetMin === 'number' ? item.budgetMin : undefined,
      budgetMax: typeof item.budgetMax === 'number' ? item.budgetMax : undefined,
      completenessScore:
        typeof item.completenessScore === 'number' ? item.completenessScore : undefined,
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
    };
  } catch (error) {
    if (error instanceof Error) {
      return rejectWithValue(error.message);
    }
    return rejectWithValue('Không thể tạo người nhận');
  }
});

/**
 * Xóa người nhận theo ID khỏi server và local state.
 *
 * @param id - ID người nhận cần xóa.
 */
export const deleteRecipient = createAsyncThunk<string, string, { rejectValue: string }>(
  'recipient/deleteRecipient',
  async (id, { rejectWithValue }) => {
    try {
      await recipientApi.remove(id);
      // Trả về id để slice biết cần xóa item nào khỏi danh sách
      return id;
    } catch (error) {
      if (error instanceof Error) {
        return rejectWithValue(error.message);
      }
      return rejectWithValue('Không thể xóa người nhận');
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
        state.errorMessage = action.payload ?? action.error.message ?? 'Lỗi không xác định';
        state.items = state.items ?? [];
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
        state.errorMessage = action.payload ?? action.error.message ?? 'Lỗi không xác định';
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
        state.items = (state.items ?? []).filter((item) => String(item.id) !== String(action.payload));
        // Bỏ chọn nếu item bị xóa đang được chọn
        if (String(state.selectedId) === String(action.payload)) {
          state.selectedId = null;
        }
      })
      .addCase(deleteRecipient.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? action.error.message ?? 'Lỗi không xác định';
      });
  },
});

export const { selectRecipient, clearSelection } = recipientSlice.actions;
export const recipientReducer = recipientSlice.reducer;
