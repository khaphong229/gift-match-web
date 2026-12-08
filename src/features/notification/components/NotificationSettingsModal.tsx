'use client';

import { useState } from 'react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import {
  subscribeToPushNotifications,
  unsubscribeFromPushNotifications,
} from '../services/pushNotification';
import type { NotificationSettings } from '../types';

const DEFAULT_CHECKIN_REMIND_TIME = '21:00';

const CHECKIN_REMIND_TIME_OPTIONS = [
  '07:00',
  '08:00',
  '09:00',
  '12:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
  '21:00',
  '22:00',
  '23:00',
];

type NotificationSettingsModalProps = {
  isOpen: boolean;
  settings: NotificationSettings | null;
  isLoading?: boolean;
  onClose: () => void;
  onSave: (settings: Partial<NotificationSettings>) => Promise<void> | void;
};

const buildInitialFormData = (
  settings: NotificationSettings | null,
): Partial<NotificationSettings> => {
  const source: Partial<NotificationSettings> = settings ?? {};
  return {
    remindEvent7Days: source.remindEvent7Days ?? true,
    remindEvent3Days: source.remindEvent3Days ?? true,
    remindEvent1Day: source.remindEvent1Day ?? true,
    remindEventSameDay: source.remindEventSameDay ?? false,
    giftRecommendations: source.giftRecommendations ?? true,
    priceDropAlerts: source.priceDropAlerts ?? false,
    promotionsAndVouchers: source.promotionsAndVouchers ?? false,
    dailyCheckinReminder: source.dailyCheckinReminder ?? true,
    dailyCheckinRemindTime: source.dailyCheckinRemindTime ?? DEFAULT_CHECKIN_REMIND_TIME,
    luckySpinReminder: source.luckySpinReminder ?? false,
    remindSpecialHolidays: source.remindSpecialHolidays ?? true,
    specialHolidayRemindTime: source.specialHolidayRemindTime ?? '08:00',
    specialHolidayDaysBefore: source.specialHolidayDaysBefore ?? 3,
    channelInApp: source.channelInApp ?? true,
    channelWebPush: source.channelWebPush ?? false,
    channelEmail: source.channelEmail ?? true,
  };
};

const enableWebPush = async (userId?: number, email?: string) => {
  const res = await subscribeToPushNotifications(userId, email);
  if (!res.success && res.permission === 'denied') {
    console.warn(
      'Trình duyệt đang chặn thông báo. Vui lòng bật lại quyền Thông báo trên thanh địa chỉ trình duyệt để kích hoạt.',
    );
  }
};

const getSwitchTrackClassName = (props: { checked: boolean; disabled?: boolean }) => {
  if (props.disabled) {
    return 'cursor-not-allowed bg-[#FDE8E1]/60 opacity-80';
  }
  return props.checked ? 'bg-[#EF6B5B]' : 'bg-[#ECE6DA]';
};

const SwitchToggle = (props: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  badge?: string;
  onChange?: (checked: boolean) => void;
}) => (
  <div className="flex items-center justify-between gap-4 py-3">
    <div className="flex-1 pr-2">
      <div className="flex items-center gap-2">
        <label
          htmlFor={props.id}
          className={`text-sm font-bold ${
            props.disabled ? 'text-[#23272D]' : 'cursor-pointer text-[#23272D]'
          }`}
        >
          {props.label}
        </label>
        {props.badge && (
          <span className="rounded-full bg-[#FDF3D8] px-2 py-0.5 text-[10px] font-extrabold text-[#7A5300]">
            {props.badge}
          </span>
        )}
      </div>
      <p className="mt-0.5 text-xs font-medium text-[#7D828A]">{props.description}</p>
    </div>

    <button
      id={props.id}
      type="button"
      role="switch"
      aria-checked={props.checked}
      aria-label={props.label}
      disabled={props.disabled}
      onClick={() => {
        if (!props.disabled) {
          props.onChange?.(!props.checked);
        }
      }}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${getSwitchTrackClassName(
        props,
      )}`}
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

type NotificationSettingsFormProps = {
  settings: NotificationSettings | null;
  isLoading?: boolean;
  saving: boolean;
  saveSuccess: boolean;
  onClose: () => void;
  onSave: (formData: Partial<NotificationSettings>) => Promise<void>;
};

const NotificationSettingsForm = (props: NotificationSettingsFormProps) => {
  const { user } = useAuth();
  const [formData, setFormData] = useState<Partial<NotificationSettings>>(() =>
    buildInitialFormData(props.settings),
  );

  const handleChange = <K extends keyof NotificationSettings>(
    key: K,
    value: NotificationSettings[K],
  ) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }));

    if (key === 'channelWebPush') {
      if (value) {
        const userId = user?.id ? Number(user.id) : undefined;
        void enableWebPush(userId, user?.email);
      } else {
        void unsubscribeFromPushNotifications();
      }
    }
  };

  const handleSave = () => {
    void props.onSave(formData);
  };

  return (
    <dialog
      open
      aria-modal="true"
      aria-labelledby="notification-settings-title"
      className="fixed inset-0 z-50 flex size-full max-h-none max-w-none items-center justify-center bg-transparent p-4 text-inherit"
    >
      {/* Backdrop */}
      <div
        role="presentation"
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={props.onClose}
      />

      {/* Modal Dialog Content */}
      <div className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[28px] border border-[#ECE6DA] bg-[#FCF9F2] p-6 shadow-2xl sm:p-8">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#ECE6DA] pb-4">
          <div>
            <h2
              id="notification-settings-title"
              className="text-xl font-bold tracking-tight text-[#23272D]"
            >
              Cấu hình thông báo
            </h2>
            <p className="mt-1 text-xs font-semibold text-[#7D828A]">
              Tùy chỉnh các thông báo GiGi gửi đến bạn và các kênh nhận tin.
            </p>
          </div>
          <button
            type="button"
            onClick={props.onClose}
            aria-label="Đóng popup"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#ECE6DA] bg-white text-[#7D828A] transition-colors hover:bg-[#F3EFE6] hover:text-[#23272D]"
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
          <div className="rounded-2xl border border-[#ECE6DA] bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#ECE6DA] pb-2.5">
              <span className="text-xs font-black tracking-wider text-[#23272D] uppercase">
                1. Thông báo an toàn & bảo mật
              </span>
              <span className="rounded-full bg-[#FDE8E1] px-2.5 py-0.5 text-[11px] font-bold text-[#EF6B5B]">
                Bắt buộc
              </span>
            </div>

            <div className="divide-y divide-[#F3EFE6]">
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
            <p className="mt-2 text-[11px] font-medium text-[#7D828A] italic">
              * Theo chính sách an toàn của GiftMatch, hai loại thông báo trên không thể tắt để đảm
              bảo bảo vệ tài khoản và tài sản của bạn.
            </p>
          </div>

          {/* Section 2: Nhắc hẹn & Gợi ý quà (TÙY CHỌN) */}
          <div className="rounded-2xl border border-[#ECE6DA] bg-white p-5 shadow-2xs">
            <div className="border-b border-[#ECE6DA] pb-2.5">
              <span className="text-xs font-black tracking-wider text-[#23272D] uppercase">
                2. Nhắc nhở sự kiện & Gợi ý quà
              </span>
            </div>

            <div className="divide-y divide-[#F3EFE6]">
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
              <div>
                <SwitchToggle
                  id="checkin-reminder"
                  label="Nhắc điểm danh nhận Xu GiGi"
                  description={`Nhắc lúc ${formData.dailyCheckinRemindTime ?? DEFAULT_CHECKIN_REMIND_TIME} hằng ngày nếu bạn chưa điểm danh — gửi In-app, Email và Web Push`}
                  checked={Boolean(formData.dailyCheckinReminder)}
                  onChange={(val) => {
                    handleChange('dailyCheckinReminder', val);
                  }}
                />
                {Boolean(formData.dailyCheckinReminder) && (
                  <div className="-mt-1 flex items-center gap-2 pb-3">
                    <label
                      htmlFor="checkin-remind-time"
                      className="text-xs font-bold text-[#23272D]"
                    >
                      Giờ nhắc:
                    </label>
                    <select
                      id="checkin-remind-time"
                      value={formData.dailyCheckinRemindTime ?? DEFAULT_CHECKIN_REMIND_TIME}
                      onChange={(e) => {
                        handleChange('dailyCheckinRemindTime', e.target.value);
                      }}
                      className="rounded-lg border border-[#ECE6DA] bg-white px-2.5 py-1 text-xs font-semibold text-[#23272D] shadow-2xs outline-none focus:border-[#EF6B5B]"
                    >
                      {[
                        ...new Set([
                          ...CHECKIN_REMIND_TIME_OPTIONS,
                          formData.dailyCheckinRemindTime ?? DEFAULT_CHECKIN_REMIND_TIME,
                        ]),
                      ]
                        .toSorted()
                        .map((time) => (
                          <option key={time} value={time}>
                            {time === DEFAULT_CHECKIN_REMIND_TIME ? `${time} (Mặc định)` : time}
                          </option>
                        ))}
                    </select>
                  </div>
                )}
              </div>
              <SwitchToggle
                id="price-drop"
                label="Giảm giá & Khuyến mãi quà đã lưu"
                description="Thông báo khi món quà trong Wishlist giảm giá (sắp ra mắt)"
                checked={false}
                disabled={true}
                badge="Sắp ra mắt"
              />

              {/* Cấu hình sự kiện đặc biệt & ngày lễ cả nước */}
              <div className="mt-3 rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-4.5">
                <SwitchToggle
                  id="special-holidays-toggle"
                  label="Nhắc nhở ngày lễ & sự kiện đặc biệt cả nước"
                  description="Tự động nhắc các ngày lễ toàn quốc hàng năm (như 20/11, 20/10, 8/3, Tết...) kèm gợi ý quà phù hợp từng dịp"
                  checked={formData.remindSpecialHolidays ?? true}
                  badge="Sự kiện đặc biệt"
                  onChange={(val) => {
                    handleChange('remindSpecialHolidays', val);
                  }}
                />

                {(formData.remindSpecialHolidays ?? true) && (
                  <div className="mt-2.5 border-t border-[#ECE6DA] pt-3">
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex items-center gap-2">
                        <label
                          htmlFor="special-holiday-days"
                          className="text-xs font-bold text-[#23272D]"
                        >
                          Nhắc trước:
                        </label>
                        <select
                          id="special-holiday-days"
                          value={formData.specialHolidayDaysBefore ?? 3}
                          onChange={(e) => {
                            handleChange('specialHolidayDaysBefore', Number(e.target.value));
                          }}
                          className="rounded-lg border border-[#ECE6DA] bg-white px-2.5 py-1 text-xs font-semibold text-[#23272D] shadow-2xs outline-none focus:border-[#EF6B5B]"
                        >
                          <option value={0}>Đúng ngày diễn ra</option>
                          <option value={1}>Trước 1 ngày</option>
                          <option value={3}>Trước 3 ngày (Mặc định)</option>
                          <option value={5}>Trước 5 ngày</option>
                          <option value={7}>Trước 7 ngày</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        <label
                          htmlFor="special-holiday-time"
                          className="text-xs font-bold text-[#23272D]"
                        >
                          Khung giờ nhắc:
                        </label>
                        <select
                          id="special-holiday-time"
                          value={formData.specialHolidayRemindTime ?? '08:00'}
                          onChange={(e) => {
                            handleChange('specialHolidayRemindTime', e.target.value);
                          }}
                          className="rounded-lg border border-[#ECE6DA] bg-white px-2.5 py-1 text-xs font-semibold text-[#23272D] shadow-2xs outline-none focus:border-[#EF6B5B]"
                        >
                          <option value="07:00">07:00</option>
                          <option value="08:00">08:00 (Mặc định)</option>
                          <option value="09:00">09:00</option>
                          <option value="10:00">10:00</option>
                          <option value="11:00">11:00</option>
                          <option value="13:00">13:00</option>
                          <option value="14:00">14:00</option>
                          <option value="18:00">18:00</option>
                          <option value="19:00">19:00</option>
                          <option value="20:00">20:00</option>
                          <option value="21:00">21:00</option>
                        </select>
                      </div>
                    </div>
                    <p className="mt-2 text-[11px] font-medium text-[#7D828A] italic">
                      * Cấu hình số ngày và khung giờ trên chỉ áp dụng riêng cho các ngày lễ và sự
                      kiện đặc biệt cả nước.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section 3: Kênh nhận thông báo */}
          <div className="rounded-2xl border border-[#ECE6DA] bg-white p-5 shadow-2xs">
            <div className="border-b border-[#ECE6DA] pb-2.5">
              <span className="text-xs font-black tracking-wider text-[#23272D] uppercase">
                3. Kênh nhận tin
              </span>
            </div>

            <div className="divide-y divide-[#F3EFE6]">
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
        <div className="mt-8 flex items-center justify-end gap-3 border-t border-[#ECE6DA] pt-5">
          {props.saveSuccess && (
            <span className="text-xs font-bold text-[#EF6B5B]">✓ Đã lưu cài đặt thành công!</span>
          )}
          <button
            type="button"
            onClick={props.onClose}
            disabled={props.saving || props.isLoading}
            className="inline-flex h-10 items-center justify-center rounded-full border border-[#ECE6DA] bg-white px-5 text-sm font-bold text-[#23272D] transition-colors hover:bg-[#F3EFE6]"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={props.saving || props.isLoading}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#EF6B5B] px-6 text-sm font-bold text-white shadow-md transition-all hover:bg-[#D95D4C] active:scale-98 disabled:opacity-50"
          >
            {props.saving ? 'Đang lưu...' : 'Lưu cấu hình'}
          </button>
        </div>
      </div>
    </dialog>
  );
};

/**
 * Cửa sổ cấu hình bật/tắt thông báo và các kênh nhận tin của người dùng.
 *
 * @param props - Trạng thái mở, cài đặt hiện tại, trạng thái tải và các hàm đóng/lưu.
 * @returns Hộp thoại cài đặt thông báo hoặc `null` khi đóng.
 */
export const NotificationSettingsModal = (props: NotificationSettingsModalProps) => {
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  if (!props.isOpen) {
    return null;
  }

  const settingsKey = JSON.stringify(props.settings ?? null);

  const handleSave = async (formData: Partial<NotificationSettings>) => {
    setSaving(true);
    try {
      await props.onSave({
        ...formData,
        accountSecurity: true, // Mandatory
        criticalTransactions: true, // Mandatory
      });
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        props.onClose();
      }, 700);
    } finally {
      setSaving(false);
    }
  };

  return (
    <NotificationSettingsForm
      key={settingsKey}
      settings={props.settings}
      isLoading={props.isLoading}
      saving={saving}
      saveSuccess={saveSuccess}
      onClose={props.onClose}
      onSave={handleSave}
    />
  );
};
