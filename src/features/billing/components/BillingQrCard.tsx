'use client';

/**
 * BillingQrCard — Cột trái hiển thị mã VietQR payOS động, thông tin chuyển khoản kèm nút sao chép,
 * đồng hồ đếm ngược `expiresAt` và tiến trình đối soát giao dịch trên `/thanh-toan`.
 */

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, Card, IconButton, InlineAlert } from '@/components/ui';
import type { CheckoutOrderStatus } from '@/features/billing/types';
import {
  calculateRemainingSeconds,
  formatCountdownMmSs,
  isTerminalFailureStatus,
} from '@/features/billing/utils/billingHttp';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';

const COUNTDOWN_TICK_MS = 1000;

const QR_CELL_COORDS: readonly (readonly [number, number])[] = [
  [56, 16],
  [64, 24],
  [80, 8],
  [96, 16],
  [112, 24],
  [64, 56],
  [80, 64],
  [96, 56],
  [112, 72],
  [128, 64],
  [16, 72],
  [32, 88],
  [56, 88],
  [88, 88],
  [120, 96],
  [152, 80],
  [24, 112],
  [64, 120],
  [88, 112],
  [104, 128],
  [136, 120],
  [160, 112],
  [72, 144],
  [96, 152],
  [120, 144],
  [144, 152],
  [160, 160],
];

const VIETQR_BANK_DISPLAY_NAMES: Readonly<Record<string, string>> = {
  MBB: 'MBBank (MB)',
  MB: 'MBBank (MB)',
  '970422': 'MBBank (MB)',
  VCB: 'Vietcombank (VCB)',
  '970436': 'Vietcombank (VCB)',
  BIDV: 'BIDV',
  '970418': 'BIDV',
  TCB: 'Techcombank (TCB)',
  '970407': 'Techcombank (TCB)',
  ACB: 'ACB',
  '970416': 'ACB',
  VPB: 'VPBank (VPB)',
  '970432': 'VPBank (VPB)',
  TPB: 'TPBank (TPB)',
  '970423': 'TPBank (TPB)',
  OCB: 'OCB',
  '970448': 'OCB',
  HDB: 'HDBank (HDB)',
  '970437': 'HDBank (HDB)',
  CTG: 'VietinBank (CTG)',
  '970415': 'VietinBank (CTG)',
  STB: 'Sacombank (STB)',
  '970403': 'Sacombank (STB)',
  VIB: 'VIB',
  '970441': 'VIB',
  SHB: 'SHB',
  '970443': 'SHB',
  VBA: 'Agribank',
  AGRIBANK: 'Agribank',
  '970405': 'Agribank',
};

/** Normalized live QR and bank transfer metadata for the checkout QR card. */
export type ResolvedOrderQrData = {
  orderId: string;
  orderCode: string;
  amountVnd: number;
  qrCodeUrl: string | null;
  bankName: string | null;
  accountName: string | null;
  qrAccount: string | null;
  transferContent: string;
  expiresAt: string | null;
  orderStatus: CheckoutOrderStatus;
};

/**
 * Formats a bank code, BIN, or name returned by payOS into a readable bank display name.
 *
 * @param bankName - Raw bank code, BIN, or name from backend payload.
 * @returns Readable bank name or `'payOS VietQR'` fallback.
 */
const formatPayosBankName = (bankName: string | null): string => {
  const trimmed = bankName?.trim();
  if (!trimmed) {
    return 'payOS VietQR';
  }
  const upper = trimmed.toUpperCase();
  return VIETQR_BANK_DISPLAY_NAMES[upper] ?? trimmed;
};

/**
 * Renders the decorative VietQR fallback SVG graphic when a live QR image URL is not yet available.
 *
 * @param props - Accessible label describing the QR graphic.
 * @returns Styled SVG QR box using design-system CSS variables.
 */
const VietQrGraphic = (props: { ariaLabel: string }) => (
  <div
    aria-label={props.ariaLabel}
    className="shrink-0 rounded-xl border border-gm-outline bg-gm-surface p-3 shadow-gm-card-sm"
  >
    <svg
      width="208"
      height="208"
      viewBox="0 0 184 184"
      aria-hidden="true"
      className="block h-48 w-48 sm:h-52 sm:w-52"
    >
      <rect width="184" height="184" fill="var(--color-gm-surface)" />
      <rect
        x="4"
        y="4"
        width="44"
        height="44"
        rx="6"
        fill="var(--color-gm-surface)"
        stroke="var(--color-gm-ink)"
        strokeWidth="8"
      />
      <rect x="18" y="18" width="16" height="16" rx="2" fill="var(--color-gm-ink)" />
      <rect
        x="136"
        y="4"
        width="44"
        height="44"
        rx="6"
        fill="var(--color-gm-surface)"
        stroke="var(--color-gm-ink)"
        strokeWidth="8"
      />
      <rect x="150" y="18" width="16" height="16" rx="2" fill="var(--color-gm-ink)" />
      <rect
        x="4"
        y="136"
        width="44"
        height="44"
        rx="6"
        fill="var(--color-gm-surface)"
        stroke="var(--color-gm-ink)"
        strokeWidth="8"
      />
      <rect x="18" y="150" width="16" height="16" rx="2" fill="var(--color-gm-ink)" />
      {QR_CELL_COORDS.map((coord) => (
        <rect
          key={`${coord[0]}-${coord[1]}`}
          x={coord[0]}
          y={coord[1]}
          width="10"
          height="10"
          rx="2"
          fill="var(--color-gm-ink)"
        />
      ))}
      <rect x="76" y="76" width="32" height="32" rx="8" fill="var(--color-gm-primary)" />
      <circle cx="92" cy="92" r="7" fill="var(--color-gm-coin)" />
    </svg>
  </div>
);

/**
 * Renders the live payOS QR image (`unoptimized`) or falls back to `VietQrGraphic`.
 *
 * @param props - Optional external QR image URL and accessible label.
 * @returns QR image container element.
 */
const DynamicOrderQrBox = (props: { qrCodeUrl: string | null; ariaLabel: string }) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (props.qrCodeUrl && failedUrl !== props.qrCodeUrl) {
    return (
      <div className="shrink-0 rounded-xl border border-gm-outline bg-gm-surface p-3 shadow-gm-card-sm">
        <Image
          src={props.qrCodeUrl}
          alt={props.ariaLabel}
          width={208}
          height={208}
          unoptimized
          onError={() => {
            setFailedUrl(props.qrCodeUrl);
          }}
          className="h-48 w-48 rounded-lg object-contain sm:h-52 sm:w-52"
        />
      </div>
    );
  }

  return <VietQrGraphic ariaLabel={props.ariaLabel} />;
};

/**
 * Displays a live `mm:ss` countdown badge until `expiresAt`.
 *
 * @param props - ISO expiration timestamp, countdown formatter, and expired label.
 * @returns Countdown pill badge, or `null` when no valid expiration exists.
 */
const OrderExpiryCountdown = (props: {
  expiresAt: string | null;
  formatLabel: (mmSs: string) => string;
  expiredLabel: string;
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setNowMs(Date.now());
    }, COUNTDOWN_TICK_MS);

    return () => {
      window.clearInterval(timerId);
    };
  }, []);

  const remaining = calculateRemainingSeconds(props.expiresAt, nowMs);
  if (remaining === null) {
    return null;
  }

  if (remaining <= 0) {
    return <Badge variant="error">{props.expiredLabel}</Badge>;
  }

  return (
    <Badge variant="primary" icon={<AppIcon name="clock" size={13} />}>
      {props.formatLabel(formatCountdownMmSs(remaining))}
    </Badge>
  );
};

/**
 * Renders bank transfer account rows in rounded cream pills next to the live payOS QR code.
 *
 * @param props - Active QR order data, copied field key, and copy callback.
 * @returns Stacked bank transfer info rows with quick-copy controls.
 */
const QrTransferDetailsList = (props: {
  orderData: ResolvedOrderQrData;
  copiedField: string | null;
  onCopyText: (fieldKey: string, value: string) => void;
}) => {
  const displayBankName = formatPayosBankName(props.orderData.bankName);

  return (
    <div className="flex w-full min-w-0 flex-1 flex-col gap-2.5 text-sm">
      <div className="flex items-center justify-between gap-3 rounded-xl bg-gm-canvas px-3.5 py-2.5">
        <span className="text-xs font-medium text-gm-ink-muted">Ngân hàng</span>
        <span className="text-right font-semibold text-gm-ink">{displayBankName}</span>
      </div>

      {props.orderData.accountName && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-gm-canvas px-3.5 py-2.5">
          <span className="text-xs font-medium text-gm-ink-muted">Chủ tài khoản</span>
          <span className="text-right font-semibold text-gm-ink">
            {props.orderData.accountName}
          </span>
        </div>
      )}

      {props.orderData.qrAccount && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-gm-canvas px-3.5 py-2.5">
          <span className="text-xs font-medium text-gm-ink-muted">Số tài khoản</span>
          <div className="inline-flex items-center justify-end gap-2">
            <span className="font-mono font-semibold text-gm-ink">{props.orderData.qrAccount}</span>
            {props.copiedField === 'qr-account' && <Badge variant="primary">Đã chép</Badge>}
            <IconButton
              icon="copy"
              size="md"
              variant="neutral"
              className="size-9!"
              label="Sao chép số tài khoản"
              onClick={() => {
                props.onCopyText('qr-account', props.orderData.qrAccount ?? '');
              }}
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 rounded-xl bg-gm-canvas px-3.5 py-2.5">
        <span className="text-xs font-medium text-gm-ink-muted">Số tiền chuyển</span>
        <div className="inline-flex items-center justify-end gap-2">
          <span className="font-bold text-gm-ink tabular-nums">
            {formatCurrencyVnd(props.orderData.amountVnd)}
          </span>
          {props.copiedField === 'qr-amount' && <Badge variant="primary">Đã chép</Badge>}
          <IconButton
            icon="copy"
            size="md"
            variant="neutral"
            className="size-9!"
            label="Sao chép số tiền"
            onClick={() => {
              props.onCopyText('qr-amount', String(props.orderData.amountVnd));
            }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-xl bg-gm-canvas px-3.5 py-2.5">
        <span className="text-xs font-medium text-gm-ink-muted">Nội dung CK</span>
        <div className="inline-flex min-w-0 items-center justify-end gap-2">
          <span className="text-right font-bold break-all text-gm-primary-ink">
            {props.orderData.transferContent}
          </span>
          {props.copiedField === 'qr-content' && <Badge variant="primary">Đã chép</Badge>}
          <IconButton
            icon="copy"
            size="md"
            variant="neutral"
            className="size-9!"
            label="Sao chép nội dung chuyển khoản"
            onClick={() => {
              props.onCopyText('qr-content', props.orderData.transferContent);
            }}
          />
        </div>
      </div>
    </div>
  );
};

/**
 * Renders the compact 1-row quick-guide bar for VietQR transfer steps.
 *
 * @returns Compact 3-step horizontal guide bar.
 */
const QuickGuideBar = () => (
  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-gm-canvas px-3.5 py-2.5 text-xs font-medium text-gm-ink-secondary">
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gm-primary-soft text-[11px] font-bold text-gm-primary-ink">
        1
      </span>
      <span>Mở app ngân hàng</span>
    </span>
    <span className="text-gm-ink-muted" aria-hidden="true">
      ·
    </span>
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gm-primary-soft text-[11px] font-bold text-gm-primary-ink">
        2
      </span>
      <span>Quét mã VietQR</span>
    </span>
    <span className="text-gm-ink-muted" aria-hidden="true">
      ·
    </span>
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gm-primary-soft text-[11px] font-bold text-gm-primary-ink">
        3
      </span>
      <span>Tự động kích hoạt trong 5 giây</span>
    </span>
  </div>
);

/**
 * Renders the live 5-second auto-reconciliation status bar with order reference code.
 *
 * @param props - Active checkout order code.
 * @returns Live polling indicator strip.
 */
const ReconcileStatusBar = (props: { orderCode: string }) => (
  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gm-outline bg-gm-canvas px-4 py-3 text-xs font-semibold">
    <div className="flex items-center gap-2.5 text-gm-ink-secondary">
      <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-gm-primary motion-reduce:animate-none" />
      <span>Đang tự động đối soát giao dịch mỗi 5 giây...</span>
    </div>
    <span className="font-mono text-gm-ink-muted">{`Mã đơn: #${props.orderCode}`}</span>
  </div>
);

/**
 * Renders the dynamic body of the QR payment card according to loading, failure, or active order state.
 *
 * @param props - Active QR order data, loading/error states, copy state, and action callbacks.
 * @returns Body content inside the QR payment section.
 */
const CheckoutQrCardBody = (props: {
  orderData: ResolvedOrderQrData | null;
  isLoadingQr: boolean;
  isReconciling: boolean;
  isPlanAlreadyActive: boolean;
  copiedField: string | null;
  onCopyText: (fieldKey: string, value: string) => void;
  onManualReconcile: () => void;
  onRegenerateOrder: () => void;
  onGoManageSubscription: () => void;
}) => {
  if (props.isLoadingQr && !props.orderData) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-gm-outline bg-gm-canvas px-6 py-12 text-center">
        <div className="h-52 w-52 animate-pulse rounded-2xl bg-gm-outline motion-reduce:animate-none" />
        <p className="text-sm font-semibold text-gm-ink-muted">Đang khởi tạo mã QR thanh toán...</p>
      </div>
    );
  }

  if (props.orderData && isTerminalFailureStatus(props.orderData.orderStatus)) {
    return (
      <InlineAlert
        variant="error"
        title={`Đơn thanh toán không còn hiệu lực (${props.orderData.orderStatus})`}
        message="Đơn hiện tại đã hết hạn hoặc bị hủy. Bạn có thể tạo lại mã QR mới để tiếp tục thanh toán."
        actionLabel="Tạo lại mã QR"
        onActionClick={props.onRegenerateOrder}
      />
    );
  }

  if (props.orderData) {
    return (
      <>
        <div className="flex flex-col items-center gap-5 md:flex-row md:items-start">
          <div className="flex shrink-0 flex-col items-center gap-2.5 rounded-gm-card border border-gm-outline bg-gm-canvas p-4">
            <DynamicOrderQrBox
              qrCodeUrl={props.orderData.qrCodeUrl}
              ariaLabel="Mã thanh toán VietQR"
            />
            <span className="text-xs font-semibold text-gm-ink-muted">VietQR · payOS</span>
          </div>

          <QrTransferDetailsList
            orderData={props.orderData}
            copiedField={props.copiedField}
            onCopyText={props.onCopyText}
          />
        </div>

        <QuickGuideBar />

        <ReconcileStatusBar orderCode={props.orderData.orderCode} />

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            size="md"
            className="flex-1"
            isLoading={props.isReconciling}
            leftIcon={<AppIcon name="refresh" size={17} />}
            onClick={props.onManualReconcile}
          >
            Kiểm tra thanh toán ngay
          </Button>

          <Button variant="secondary" size="md" onClick={props.onRegenerateOrder}>
            Tạo lại mã QR
          </Button>
        </div>
      </>
    );
  }

  if (props.isPlanAlreadyActive) {
    return (
      <div className="flex justify-start">
        <Button variant="primary" size="md" onClick={props.onGoManageSubscription}>
          Quản lý gói
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border border-gm-outline bg-gm-canvas p-5">
      <p className="text-sm leading-relaxed text-gm-ink-secondary">
        Chọn gói thành viên phù hợp tại Bảng giá hoặc bấm tạo mã VietQR cho gói đề xuất bên cạnh.
      </p>
      <div className="flex flex-wrap items-center gap-2.5">
        <Button variant="secondary" size="md" href="/goi-cao-cap">
          Xem bảng giá gói
        </Button>
        <Button
          variant="primary"
          size="md"
          leftIcon={<AppIcon name="refresh" size={17} />}
          onClick={props.onRegenerateOrder}
        >
          Tạo mã QR ngay
        </Button>
      </div>
    </div>
  );
};

/**
 * Renders the left-hand payOS QR code and live reconciliation card.
 *
 * @param props - Active QR order data, loading/error states, copy state, and action callbacks.
 * @returns Left column QR payment card section.
 */
export const BillingQrCard = (props: {
  orderData: ResolvedOrderQrData | null;
  isLoadingQr: boolean;
  isReconciling: boolean;
  isPlanAlreadyActive: boolean;
  copiedField: string | null;
  onCopyText: (fieldKey: string, value: string) => void;
  onManualReconcile: () => void;
  onRegenerateOrder: () => void;
  onGoManageSubscription: () => void;
}) => (
  <Card as="section" radius="lg" padding="lg" className="flex min-w-0 flex-col gap-5 lg:col-span-7">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-gm-ink sm:text-xl">
          Quét mã QR bằng app Ngân hàng
        </h2>
        <p className="mt-0.5 text-xs font-medium text-gm-ink-muted">
          Hỗ trợ 40+ ngân hàng VietQR / Napas 247
        </p>
      </div>

      {props.orderData && (
        <OrderExpiryCountdown
          expiresAt={props.orderData.expiresAt}
          formatLabel={(mmSs) => `Hết hạn sau ${mmSs}`}
          expiredLabel="Hết hạn QR"
        />
      )}
    </div>

    <CheckoutQrCardBody
      orderData={props.orderData}
      isLoadingQr={props.isLoadingQr}
      isReconciling={props.isReconciling}
      isPlanAlreadyActive={props.isPlanAlreadyActive}
      copiedField={props.copiedField}
      onCopyText={props.onCopyText}
      onManualReconcile={props.onManualReconcile}
      onRegenerateOrder={props.onRegenerateOrder}
      onGoManageSubscription={props.onGoManageSubscription}
    />
  </Card>
);
