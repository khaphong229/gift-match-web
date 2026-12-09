'use client';

import { useEffect, useState } from 'react';
import type { FC } from 'react';
import { subscribeToPushNotifications } from '../services/pushNotification';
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

export type NotificationSettingsModalProps = {
  isOpen: boolean;
  settings: NotificationSettings | null;
  isLoading?: boolean;
  userId?: number;
  userEmail?: string;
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

const getSwitchTrackClassName = (props: { checked: boolean; disabled?: boolean }) => {
  if (props.disabled) {
    return 'cursor-not-allowed bg-gm-primary-soft/60 opacity-80';
  }
  return props.checked ? 'bg-gm-primary' : 'bg-gm-outline';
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
    <div className="min-w-0 flex-1 pr-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <label
          htmlFor={props.id}
          className={`text-sm font-bold ${
            props.disabled ? 'text-gm-ink' : 'cursor-pointer text-gm-ink'
          }`}
        >
          {props.label}
        </label>
        {props.badge && (
          <span className="shrink-0 rounded-full bg-gm-coin-soft px-2 py-0.5 text-[11px] font-extrabold whitespace-nowrap text-gm-coin-ink">
            {props.badge}
          </span>
        )}
      </div>
      <p className="mt-0.5 text-xs font-medium text-gm-ink-muted">{props.description}</p>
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

export const NotificationSettingsModal: FC<NotificationSettingsModalProps> = ({
  isOpen,
  settings,
  isLoading,
  userId,
  userEmail,
  onClose,
  onSave,
}) => {
  const [formData, setFormData] = useState<Partial<NotificationSettings>>(() =>
    buildInitialFormData(settings),
  );

  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [pushSetupPending, setPushSetupPending] = useState(false);
  const [pushError, setPushError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const cleanup = () => {
      cancelled = true;
    };
    if (!isOpen) {
      return cleanup;
    }

    // oxlint-disable-next-line react/react-compiler
    setFormData(buildInitialFormData(settings));
    setPushError(null);

    const updateDevicePushState = async () => {
      if (
        typeof window === 'undefined' ||
        !('serviceWorker' in navigator) ||
        !('PushManager' in window)
      ) {
        setFormData((previous) => ({ ...previous, channelWebPush: false }));
        return;
      }

      try {
        const registration = await navigator.serviceWorker.getRegistration('/');
        const subscription = await registration?.pushManager.getSubscription();
        if (!cancelled) {
          setFormData((previous) => ({
            ...previous,
            channelWebPush: Boolean(subscription) && Boolean(settings?.channelWebPush),
          }));
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setPushError(
            error instanceof Error
              ? error.message
              : 'Không thể kiểm tra cấu hình Web Push trên thiết bị này.',
          );
        }
      }
    };

    void updateDevicePushState();
    return cleanup;
  }, [isOpen, settings]);

  if (!isOpen) {
    return null;
  }

  const handleChange = async <K extends keyof NotificationSettings>(
    key: K,
    value: NotificationSettings[K],
  ) => {
    if (key === 'channelWebPush') {
      setPushError(null);
      if (value) {
        setPushSetupPending(true);
        try {
          const result = await subscribeToPushNotifications(userId, userEmail);
          setFormData((previous) => ({ ...previous, channelWebPush: result.success }));
          if (!result.success) {
            setPushError(result.error ?? 'Không thể bật Web Push trên thiết bị này.');
          }
        } catch (error: unknown) {
          setFormData((previous) => ({ ...previous, channelWebPush: false }));
          setPushError(
            error instanceof Error ? error.message : 'Không thể bật Web Push trên thiết bị này.',
          );
        } finally {
          setPushSetupPending(false);
        }
      } else {
        setFormData((previous) => ({ ...previous, channelWebPush: false }));
      }
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }));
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
        onClick={onClose}
      />

      {/* Modal Dialog Content */}
      <div className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[28px] border border-gm-outline bg-gm-canvas p-5 shadow-2xl sm:p-8">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-gm-outline pb-4">
          <div className="min-w-0 flex-1">
            <h2
              id="notification-settings-title"
              className="text-xl font-bold tracking-tight text-gm-ink"
            >
              Cấu hình thông báo
            </h2>
            <p className="mt-1 text-xs font-semibold text-gm-ink-muted">
              Tùy chỉnh các thông báo GiGi gửi đến bạn và các kênh nhận tin.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng popup"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gm-outline bg-gm-surface text-gm-ink-muted transition-colors hover:bg-gm-surface-muted hover:text-gm-ink"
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
          <div className="rounded-2xl border border-gm-outline bg-gm-surface p-4 shadow-2xs sm:p-5">
            <div className="flex items-center justify-between gap-2 border-b border-gm-outline pb-2.5">
              <span className="text-xs font-black tracking-wider text-gm-ink uppercase">
                1. Thông báo an toàn & bảo mật
              </span>
              <span className="shrink-0 rounded-full bg-gm-primary-soft px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-gm-primary-ink">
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
                  void handleChange('remindEvent7Days', val);
                }}
              />
              <SwitchToggle
                id="remind-3"
                label="Nhắc trước 3 ngày"
                description="Thời điểm lý tưởng để đặt hàng online giao kịp đúng hẹn"
                checked={Boolean(formData.remindEvent3Days)}
                onChange={(val) => {
                  void handleChange('remindEvent3Days', val);
                }}
              />
              <SwitchToggle
                id="remind-1"
                label="Nhắc trước 1 ngày"
                description="Cảnh báo gấp trước ngày sự kiện diễn ra"
                checked={Boolean(formData.remindEvent1Day)}
                onChange={(val) => {
                  void handleChange('remindEvent1Day', val);
                }}
              />
              <SwitchToggle
                id="remind-sameday"
                label="Nhắc trong ngày sự kiện"
                description="Thông báo vào sáng sớm ngày đặc biệt diễn ra"
                checked={Boolean(formData.remindEventSameDay)}
                onChange={(val) => {
                  void handleChange('remindEventSameDay', val);
                }}
              />
              <SwitchToggle
                id="suggested-gifts"
                label="Kèm 3–5 món quà gợi ý trong thông báo"
                description="GiGi tự động phân tích sở thích người nhận và gửi sẵn quà hợp gu"
                checked={Boolean(formData.giftRecommendations)}
                onChange={(val) => {
                  void handleChange('giftRecommendations', val);
                }}
              />
              <div>
                <SwitchToggle
                  id="checkin-reminder"
                  label="Nhắc điểm danh nhận Xu GiGi"
                  description={`Nhắc lúc ${formData.dailyCheckinRemindTime ?? DEFAULT_CHECKIN_REMIND_TIME} hằng ngày nếu bạn chưa điểm danh — gửi In-app, Email và Web Push`}
                  checked={Boolean(formData.dailyCheckinReminder)}
                  onChange={(val) => {
                    void handleChange('dailyCheckinReminder', val);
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
                        void handleChange('dailyCheckinRemindTime', e.target.value);
                      }}
                      className="min-h-10 rounded-lg border border-gm-outline bg-gm-surface px-3 py-1.5 text-base font-semibold text-gm-ink shadow-2xs outline-none focus:border-gm-primary sm:min-h-8 sm:py-1 sm:text-xs"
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
                    void handleChange('remindSpecialHolidays', val);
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
                            void handleChange('specialHolidayDaysBefore', Number(e.target.value));
                          }}
                          className="min-h-10 rounded-lg border border-gm-outline bg-gm-surface px-3 py-1.5 text-base font-semibold text-gm-ink shadow-2xs outline-none focus:border-gm-primary sm:min-h-8 sm:py-1 sm:text-xs"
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
                            void handleChange('specialHolidayRemindTime', e.target.value);
                          }}
                          className="min-h-10 rounded-lg border border-gm-outline bg-gm-surface px-3 py-1.5 text-base font-semibold text-gm-ink shadow-2xs outline-none focus:border-gm-primary sm:min-h-8 sm:py-1 sm:text-xs"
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
                  void handleChange('channelInApp', val);
                }}
              />
              <SwitchToggle
                id="channel-push"
                label="Trình duyệt Web Push"
                description="Nhận thông báo nổi ngay cả khi bạn không mở tab GiftMatch"
                checked={Boolean(formData.channelWebPush)}
                disabled={pushSetupPending}
                onChange={(val) => {
                  void handleChange('channelWebPush', val);
                }}
              />
              {pushError && (
                <p role="alert" className="pb-3 text-xs font-semibold text-[#C83E3B]">
                  {pushError}
                </p>
              )}
              <SwitchToggle
                id="channel-email"
                label="Thư điện tử (Email)"
                description="Nhận thư tổng kết gợi ý quà chu đáo đến email đăng ký"
                checked={Boolean(formData.channelEmail)}
                onChange={(val) => {
                  void handleChange('channelEmail', val);
                }}
              />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-8 flex items-center justify-end gap-3 border-t border-[#ECE6DA] pt-5">
          {saveSuccess && (
            <span className="text-xs font-bold text-[#EF6B5B]">✓ Đã lưu cài đặt thành công!</span>
          )}
          <button
            type="button"
            onClick={onClose}
            disabled={saving || isLoading}
            className="inline-flex h-10 items-center justify-center rounded-full border border-[#ECE6DA] bg-white px-5 text-sm font-bold text-[#23272D] transition-colors hover:bg-[#F3EFE6]"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || isLoading}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#EF6B5B] px-6 text-sm font-bold text-white shadow-md transition-all hover:bg-[#D95D4C] active:scale-98 disabled:opacity-50"
          >
            {saving ? 'Đang lưu...' : 'Lưu cấu hình'}
          </button>
        </div>
      </div>
    </dialog>
  );
};
