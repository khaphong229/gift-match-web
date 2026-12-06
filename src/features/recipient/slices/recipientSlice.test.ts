/**
 * Unit tests cho recipientSlice.
 *
 * Kiểm tra các synchronous reducers và state transitions của extraReducers.
 * Tuân thủ quy tắc: Top describe = subject; nested describe = scenarios/contexts.
 * Title ngắn gọn: verb + object + context, sentence case, không dấu chấm cuối.
 */

import { configureStore } from '@reduxjs/toolkit';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/libs/AxiosClient';
import { recipientApi } from '../services/recipientApi';
import type { Recipient, RecipientState } from '../types';
import {
  clearSelection,
  createRecipient,
  deleteRecipient,
  fetchRecipients,
  recipientReducer,
  selectRecipient,
  updateRecipient,
} from './recipientSlice';

vi.mock(import('../services/recipientApi'), async (importOriginal) => {
  const { recipientApi: original } = await importOriginal();
  return {
    recipientApi: Object.assign(original, {
      getAll: vi.fn<typeof original.getAll>(),
      create: vi.fn<typeof original.create>(),
      remove: vi.fn<typeof original.remove>(),
    }),
  };
});

const mockRecipient: Recipient = {
  id: 'rec_123',
  name: 'Nguyễn Văn A',
  relationship: 'friend',
  birthday: '1995-10-15',
  notes: 'Thích đồ công nghệ',
  createdAt: '2026-10-30T00:00:00.000Z',
  updatedAt: '2026-10-30T00:00:00.000Z',
};

const initialIdleState: RecipientState = {
  items: [],
  selectedId: null,
  status: 'idle',
  errorMessage: null,
};

describe('recipientSlice', () => {
  describe('reducers', () => {
    it('sets selected recipient id when selectRecipient is dispatched', () => {
      const state = recipientReducer(initialIdleState, selectRecipient('rec_123'));
      expect(state.selectedId).toBe('rec_123');
    });

    it('clears selected recipient id when clearSelection is dispatched', () => {
      const stateWithSelection: RecipientState = {
        ...initialIdleState,
        selectedId: 'rec_123',
      };
      const state = recipientReducer(stateWithSelection, clearSelection());
      expect(state.selectedId).toBeNull();
    });
  });

  describe('extraReducers fetchRecipients', () => {
    it('sets status to loading on fetchRecipients.pending', () => {
      const action = { type: fetchRecipients.pending.type };
      const state = recipientReducer(initialIdleState, action);
      expect(state.status).toBe('loading');
      expect(state.errorMessage).toBeNull();
    });

    it('populates items on fetchRecipients.fulfilled', () => {
      const action = {
        type: fetchRecipients.fulfilled.type,
        payload: [mockRecipient],
      };
      const state = recipientReducer({ ...initialIdleState, status: 'loading' }, action);
      expect(state.status).toBe('idle');
      expect(state.items).toStrictEqual([mockRecipient]);
    });

    it('sets errorMessage on fetchRecipients.rejected', () => {
      const action = {
        type: fetchRecipients.rejected.type,
        payload: { message: 'Lỗi kết nối mạng' },
      };
      const state = recipientReducer({ ...initialIdleState, status: 'loading' }, action);
      expect(state.status).toBe('failed');
      expect(state.errorMessage).toBe('Lỗi kết nối mạng');
    });
  });

  describe('extraReducers createRecipient', () => {
    it('preserves the backend message when creation is rejected', async () => {
      const backendMessage = 'Tài khoản gói FREE chỉ được tạo tối đa 3 hồ sơ người nhận.';
      const apiError = new ApiError(backendMessage, {
        status: 403,
        code: 'FORBIDDEN_FREE_PLAN_LIMIT',
      });
      vi.spyOn(recipientApi, 'create').mockRejectedValueOnce(apiError);
      const store = configureStore({ reducer: recipientReducer });

      const result = await store.dispatch(
        createRecipient({ name: 'Anh Trung', relationship: 'family' }),
      );

      expect(createRecipient.rejected.match(result)).toBeTruthy();
      expect(result).toHaveProperty('payload.message', backendMessage);
    });

    it('prepends new item on createRecipient.fulfilled', () => {
      const existingRecipient: Recipient = {
        ...mockRecipient,
        id: 'rec_999',
        name: 'Trần Thị B',
      };
      const action = {
        type: createRecipient.fulfilled.type,
        payload: mockRecipient,
      };
      const state = recipientReducer({ ...initialIdleState, items: [existingRecipient] }, action);
      expect(state.items).toHaveLength(2);
      expect(state.items[0]).toStrictEqual(mockRecipient);
    });
  });

  describe('extraReducers updateRecipient', () => {
    it('replaces the edited item on updateRecipient.fulfilled', () => {
      const action = {
        type: updateRecipient.fulfilled.type,
        payload: { ...mockRecipient, name: 'Tên mới' },
      };
      const state = recipientReducer({ ...initialIdleState, items: [mockRecipient] }, action);

      expect(state.items).toStrictEqual([{ ...mockRecipient, name: 'Tên mới' }]);
      expect(state.status).toBe('idle');
    });
  });

  describe('extraReducers deleteRecipient', () => {
    it('removes target item on deleteRecipient.fulfilled', () => {
      const action = {
        type: deleteRecipient.fulfilled.type,
        payload: 'rec_123',
      };
      const state = recipientReducer(
        { ...initialIdleState, items: [mockRecipient], selectedId: 'rec_123' },
        action,
      );
      expect(state.items).toHaveLength(0);
      expect(state.selectedId).toBeNull();
    });
  });
});
