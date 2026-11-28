'use client';

import { useState } from 'react';
import type { FC } from 'react';
import {
  subscribeToPushNotifications,
  unsubscribeFromPushNotifications,
} from '../services/pushNotification';
import type { NotificationSettings } from '../types';

export type NotificationSettingsModalProps = {
  isOpen: boolean;
  settings: NotificationSettings | null;
  isLoading?: boolean;
  onClose: () => void;
  onSave: (settings: Partial<NotificationSettings>) => Promise<void> | void;
};

const SwitchToggle = (props: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  badge?: string;
  onChange?: (checked: boolean) => void;
}) => {
  let trackClass = 'bg-[#DAD6CE]';
  if (props.disabled) {
    trackClass = 'cursor-not-allowed bg-[#8FD3C7]/60 opacity-80';
  } else if (props.checked) {
    trackClass = 'bg-[#0E7C6B]';
  }

  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="flex-1 pr-2">
        <div className="flex items-center gap-2">
          <label
            htmlFor={props.id}
            className={`text-sm font-bold ${
              props.disabled ? 'text-[#1C1F26]' : 'cursor-pointer text-[#1C1F26]'
            }`}
          >
            {props.label}
          </label>
          {props.badge && (
            <span className="rounded-full bg-[#FBF0D9] px-2 py-0.5 text-[10px] font-extrabold text-[#A46700]">
              {props.badge}
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs font-medium text-[#5B6170]">{props.description}</p>
      </div>

      <button
        id={props.id}
        type="button"
        role="switch"
        aria-label={props.label}
        aria-checked={props.checked}
        disabled={props.disabled}
        onClick={() => {
          if (!props.disabled) {
            props.onChange?.(!props.checked);
          }
        }}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${trackClass}`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
            props.checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
};

const buildReminderFormDefaults = (
  settings: NotificationSettings | null,
): Partial<NotificationSettings> => ({
  remindEvent7Days: settings?.remindEvent7Days ?? true,
  remindEvent3Days: settings?.remindEvent3Days ?? true,
  remindEvent1Day: settings?.remindEvent1Day ?? true,
  remindEventSameDay: settings?.remindEventSameDay ?? false,
  giftRecommendations: settings?.giftRecommendations ?? true,
  priceDropAlerts: settings?.priceDropAlerts ?? false,
});

const buildChannelFormDefaults = (
  settings: NotificationSettings | null,
): Partial<NotificationSettings> => ({
  promotionsAndVouchers: settings?.promotionsAndVouchers ?? false,
  dailyCheckinReminder: settings?.dailyCheckinReminder ?? true,
  luckySpinReminder: settings?.luckySpinReminder ?? false,
  channelInApp: settings?.channelInApp ?? true,
  channelWebPush: settings?.channelWebPush ?? true,
  channelEmail: settings?.channelEmail ?? true,
});

const buildInitialNotificationFormData = (
  settings: NotificationSettings | null,
): Partial<NotificationSettings> => ({
  ...buildReminderFormDefaults(settings),
  ...buildChannelFormDefaults(settings),
});

const syncWebPushPreference = async (enabled: boolean) => {
  if (enabled) {
    const res = await subscribeToPushNotifications();
    if (!res.success && res.permission === 'denied') {
      console.warn(
        'Trình duyệt đang chặn thông báo. Vui lòng bật lại quyền Thông báo trên thanh địa chỉ trình duyệt để kích hoạt.',
      );
    }
    return;
  }

  await unsubscribeFromPushNotifications();
};

export const NotificationSettingsModal: FC<NotificationSettingsModalProps> = ({
  isOpen,
  settings,
  isLoading,
  onClose,
  onSave,
}) => {
  const [formData, setFormData] = useState<Partial<NotificationSettings>>(() =>
    buildInitialNotificationFormData(settings),
  );

  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  if (!isOpen) {
    return null;
  }

  const handleChange = (key: keyof NotificationSettings, value: boolean) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }));

    if (key === 'channelWebPush') {
      void syncWebPushPreference(value);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        ...formData,
        accountSecurity: true, // Mandatory
        criticalTransactions: true, // Mandatory
      });
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        onClose();
      }, 700);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Đóng popup"
        className="fixed inset-0 cursor-pointer bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog Content */}
      <dialog
        open
        aria-modal="true"
        aria-labelledby="notification-settings-title"
        className="relative z-10 m-0 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[28px] border border-[#DAD6CE] bg-[#F7F5F0] p-6 shadow-2xl sm:p-8"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#DAD6CE] pb-4">
          <div>
            <h2
              id="notification-settings-title"
              className="text-xl font-bold tracking-tight text-[#1C1F26]"
            >
              Cấu hình thông báo
            </h2>
            <p className="mt-1 text-xs font-semibold text-[#5B6170]">
              Tùy chỉnh các thông báo GiGi gửi đến bạn và các kênh nhận tin.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng popup"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#DAD6CE] bg-white text-[#5B6170] transition-colors hover:bg-[#EFECE6] hover:text-[#1C1F26]"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Content Body */}
        <div className="mt-6 flex flex-col gap-6">
          {/* Section 1: Thông báo bảo mật (BẮT BUỘC) */}
          <div className="rounded-2xl border border-[#DAD6CE] bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#E2DED6] pb-2.5">
              <span className="text-xs font-black tracking-wider text-[#1C1F26] uppercase">
                1. Thông báo an toàn & bảo mật
              </span>
              <span className="rounded-full bg-[#E2F1EE] px-2.5 py-0.5 text-[11px] font-bold text-[#0E7C6B]">
                Bắt buộc
              </span>
            </div>

            <div className="divide-y divide-[#F0ECE1]">
              <SwitchToggle
                id="sec-account"
                label="Bảo mật tài khoản & OTP"
                description="Mã xác thực, thông báo đăng nhập thiết bị mới, đổi mật khẩu"
                checked={true}
                disabled={true}
                badge="Khóa bắt buộc"
              />
              <SwitchToggle
                id="sec-wallet"
                label="Biến động số dư & Giao dịch ví"
                description="Xác nhận thanh toán đơn hàng, cộng/trừ xu và biến động số dư lớn"
                checked={true}
                disabled={true}
                badge="Khóa bắt buộc"
              />
            </div>
            <p className="mt-2 text-[11px] font-medium text-[#7C8293] italic">
              * Theo chính sách an toàn của GiftMatch, hai loại thông báo trên không thể tắt để đảm
              bảo bảo vệ tài khoản và tài sản của bạn.
            </p>
          </div>

          {/* Section 2: Nhắc hẹn & Gợi ý quà (TÙY CHỌN) */}
          <div className="rounded-2xl border border-[#DAD6CE] bg-white p-5 shadow-2xs">
            <div className="border-b border-[#E2DED6] pb-2.5">
              <span className="text-xs font-black tracking-wider text-[#1C1F26] uppercase">
                2. Nhắc nhở sự kiện & Gợi ý quà
              </span>
            </div>

            <div className="divide-y divide-[#F0ECE1]">
              <SwitchToggle
                id="remind-7"
                label="Nhắc trước 7 ngày"
                description="Giúp bạn có đủ thời gian lên ý tưởng và chuẩn bị quà chu đáo"
                checked={Boolean(formData.remindEvent7Days)}
                onChange={(val) => {
                  handleChange('remindEvent7Days', val);
                }}
              />
              <SwitchToggle
                id="remind-3"
                label="Nhắc trước 3 ngày"
                description="Thời điểm lý tưởng để đặt hàng online giao kịp đúng hẹn"
                checked={Boolean(formData.remindEvent3Days)}
                onChange={(val) => {
                  handleChange('remindEvent3Days', val);
                }}
              />
              <SwitchToggle
                id="remind-1"
                label="Nhắc trước 1 ngày"
                description="Cảnh báo gấp trước ngày sự kiện diễn ra"
                checked={Boolean(formData.remindEvent1Day)}
                onChange={(val) => {
                  handleChange('remindEvent1Day', val);
                }}
              />
              <SwitchToggle
                id="remind-sameday"
                label="Nhắc trong ngày sự kiện"
                description="Thông báo vào sáng sớm ngày đặc biệt diễn ra"
                checked={Boolean(formData.remindEventSameDay)}
                onChange={(val) => {
                  handleChange('remindEventSameDay', val);
                }}
              />
              <SwitchToggle
                id="suggested-gifts"
                label="Kèm 3–5 món quà gợi ý trong thông báo"
                description="GiGi tự động phân tích sở thích người nhận và gửi sẵn quà hợp gu"
                checked={Boolean(formData.giftRecommendations)}
                onChange={(val) => {
                  handleChange('giftRecommendations', val);
                }}
              />
              <SwitchToggle
                id="checkin-reminder"
                label="Nhắc điểm danh nhận Xu GiGi"
                description="Thông báo trước 23:59 nếu bạn chưa điểm danh duy trì chuỗi"
                checked={Boolean(formData.dailyCheckinReminder)}
                onChange={(val) => {
                  handleChange('dailyCheckinReminder', val);
                }}
              />
              <SwitchToggle
                id="price-drop"
                label="Giảm giá & Khuyến mãi quà đã lưu"
                description="Thông báo khi món quà trong Wishlist hoặc gợi ý của bạn giảm giá sâu"
                checked={Boolean(formData.priceDropAlerts)}
                onChange={(val) => {
                  handleChange('priceDropAlerts', val);
                }}
              />
            </div>
          </div>

          {/* Section 3: Kênh nhận thông báo */}
          <div className="rounded-2xl border border-[#DAD6CE] bg-white p-5 shadow-2xs">
            <div className="border-b border-[#E2DED6] pb-2.5">
              <span className="text-xs font-black tracking-wider text-[#1C1F26] uppercase">
                3. Kênh nhận tin
              </span>
            </div>

            <div className="divide-y divide-[#F0ECE1]">
              <SwitchToggle
                id="channel-inapp"
                label="Thông báo trong ứng dụng (In-app)"
                description="Hiển thị tại quả chuông và màn hình Thông báo trên website"
                checked={Boolean(formData.channelInApp)}
                onChange={(val) => {
                  handleChange('channelInApp', val);
                }}
              />
              <SwitchToggle
                id="channel-push"
                label="Trình duyệt Web Push"
                description="Nhận thông báo nổi ngay cả khi bạn không mở tab GiftMatch"
                checked={Boolean(formData.channelWebPush)}
                onChange={(val) => {
                  handleChange('channelWebPush', val);
                }}
              />
              <SwitchToggle
                id="channel-email"
                label="Thư điện tử (Email)"
                description="Nhận thư tổng kết gợi ý quà chu đáo đến email đăng ký"
                checked={Boolean(formData.channelEmail)}
                onChange={(val) => {
                  handleChange('channelEmail', val);
                }}
              />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-8 flex items-center justify-end gap-3 border-t border-[#DAD6CE] pt-5">
          {saveSuccess && (
            <span className="text-xs font-bold text-[#0E7C6B]">✓ Đã lưu cài đặt thành công!</span>
          )}
          <button
            type="button"
            onClick={onClose}
            disabled={saving || isLoading}
            className="inline-flex h-10 items-center justify-center rounded-full border border-[#DAD6CE] bg-white px-5 text-sm font-bold text-[#1C1F26] transition-colors hover:bg-[#EFECE6]"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || isLoading}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#0E7C6B] px-6 text-sm font-bold text-white shadow-md transition-all hover:bg-[#0A5F52] active:scale-98 disabled:opacity-50"
          >
            {saving ? 'Đang lưu...' : 'Lưu cấu hình'}
          </button>
        </div>
      </dialog>
    </div>
  );
};
