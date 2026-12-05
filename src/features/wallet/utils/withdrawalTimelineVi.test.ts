import { describe, expect, it } from 'vitest';
import {
  formatWithdrawalTimelineActionVi,
  formatWithdrawalTimelineNoteVi,
  resolveEffectiveWithdrawalPayoutMethod,
} from './withdrawalTimelineVi';

describe('withdrawalTimelineVi utilities', () => {
  describe(formatWithdrawalTimelineActionVi, () => {
    it('translates uppercase backend action codes into Vietnamese labels', () => {
      expect(
        formatWithdrawalTimelineActionVi({
          status: 'PENDING',
          action: 'WITHDRAWAL_CREATED_AND_COIN_LOCKED',
        }),
      ).toBe('Tạo yêu cầu rút tiền & tạm giữ xu');

      expect(
        formatWithdrawalTimelineActionVi({
          status: 'PAID',
          action: 'ADMIN_MANUAL_TRANSFER_PAID',
        }),
      ).toBe('Chuyển khoản thủ công thành công');

      expect(
        formatWithdrawalTimelineActionVi({
          status: 'FAILED',
          action: 'PAYOS_AUTO_PAYOUT_FAILED_AND_COIN_REFUNDED',
        }),
      ).toBe('Chi hộ payOS thất bại & đã hoàn xu');
    });

    it('prefers explicit Vietnamese actionLabel over raw code when provided', () => {
      expect(
        formatWithdrawalTimelineActionVi({
          status: 'APPROVED',
          action: 'ADMIN_APPROVED_WITHDRAWAL',
          actionCode: 'ADMIN_APPROVED_WITHDRAWAL',
          actionLabel: 'Quản trị viên đã duyệt đơn',
        }),
      ).toBe('Quản trị viên đã duyệt đơn');
    });
  });

  describe(formatWithdrawalTimelineNoteVi, () => {
    it('strips internal database column names and formats legacy notes into Vietnamese', () => {
      const legacyLockNote =
        'Đã khóa 100000 Gift Coin sang locked_coin (reservation 24ce7538-13df-4274-b2cb-338f08e9852c); chờ Admin xét duyệt.';
      expect(formatWithdrawalTimelineNoteVi(legacyLockNote)).toBe(
        'Đã tạm giữ 100.000 xu và chuyển sang chờ quản trị viên xét duyệt.',
      );

      const legacyFailNote =
        'Chi hộ tự động payOS xác nhận thất bại (624); đã hoàn lại 100000 Gift Coin về số dư khả dụng của người dùng.';
      expect(formatWithdrawalTimelineNoteVi(legacyFailNote)).toBe(
        'Chi hộ tự động qua payOS thất bại (mã lỗi 624); đã hoàn lại 100.000 xu về số dư khả dụng.',
      );

      expect(formatWithdrawalTimelineNoteVi(null)).toBeNull();
    });
  });

  describe(resolveEffectiveWithdrawalPayoutMethod, () => {
    it('resolves AUTO and MANUAL from explicit field, provider, or timeline history', () => {
      expect(resolveEffectiveWithdrawalPayoutMethod({ payoutMethod: 'MANUAL' })).toBe('MANUAL');
      expect(resolveEffectiveWithdrawalPayoutMethod({ provider: 'MANUAL_BANK_TRANSFER' })).toBe(
        'MANUAL',
      );
      expect(resolveEffectiveWithdrawalPayoutMethod({ provider: 'PAYOS' })).toBe('AUTO');
      expect(
        resolveEffectiveWithdrawalPayoutMethod({
          timeline: [
            {
              status: 'PAID',
              action: 'ADMIN_MANUAL_TRANSFER_PAID',
              note: null,
              at: '2026-12-05T05:00:00.000Z',
            },
          ],
        }),
      ).toBe('MANUAL');
      expect(
        resolveEffectiveWithdrawalPayoutMethod({
          timeline: [
            {
              status: 'PENDING',
              action: 'WITHDRAWAL_CREATED_AND_COIN_LOCKED',
              note: null,
              at: '2026-12-05T05:00:00.000Z',
            },
          ],
        }),
      ).toBeNull();
    });
  });
});
