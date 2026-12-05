'use client';

/**
 * BillingQrCard — Cột trái hiển thị mã VietQR payOS động, thông tin chuyển khoản kèm nút sao chép,
 * đồng hồ đếm ngược `expiresAt` và tiến trình đối soát giao dịch trên `/thanh-toan`.
 */

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AppIcon, CheckIcon } from '@/components/icons';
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
    className="shrink-0 rounded-2xl border border-gm-outline bg-gm-surface p-4 shadow-gm-card-sm"
  >
    <svg
      width="256"
      height="256"
      viewBox="0 0 184 184"
      aria-hidden="true"
      className="block h-56 w-56 sm:h-64 sm:w-64"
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
      <div className="shrink-0 rounded-2xl border border-gm-outline bg-gm-surface p-4 shadow-gm-card-sm">
        <Image
          src={props.qrCodeUrl}
          alt={props.ariaLabel}
          width={256}
          height={256}
          unoptimized
          onError={() => {
            setFailedUrl(props.qrCodeUrl);
          }}
          className="h-56 w-56 rounded-lg object-contain sm:h-64 sm:w-64"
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

  return <Badge variant="primary">{props.formatLabel(formatCountdownMmSs(remaining))}</Badge>;
};

/**
 * Renders bank transfer account rows next to the live payOS QR code with distinct copy controls.
 *
 * @param props - Active QR order data, copied field key, and copy callback.
 * @returns Divided list of bank transfer details.
 */
const QrTransferDetailsList = (props: {
  orderData: ResolvedOrderQrData;
  copiedField: string | null;
  onCopyText: (fieldKey: string, value: string) => void;
}) => {
  const displayBankName = formatPayosBankName(props.orderData.bankName);

  return (
    <div className="w-full min-w-0 flex-1 divide-y divide-gm-outline text-sm sm:text-base">
      <div className="flex items-center justify-between gap-3 py-3">
        <span className="text-gm-ink-muted">Ngân hàng</span>
        <span className="text-right font-semibold text-gm-ink">{displayBankName}</span>
      </div>

      {props.orderData.accountName && (
        <div className="flex items-center justify-between gap-3 py-3">
          <span className="text-gm-ink-muted">Chủ tài khoản</span>
          <span className="text-right font-semibold text-gm-ink">
            {props.orderData.accountName}
          </span>
        </div>
      )}

      {props.orderData.qrAccount && (
        <div className="flex items-center justify-between gap-3 py-3">
          <span className="text-gm-ink-muted">Số tài khoản</span>
          <div className="inline-flex items-center justify-end gap-2">
            <span className="font-mono font-semibold text-gm-ink">{props.orderData.qrAccount}</span>
            {props.copiedField === 'qr-account' && <Badge variant="primary">Đã chép</Badge>}
            <IconButton
              icon="copy"
              size="sm"
              variant="neutral"
              label="Sao chép số tài khoản"
              onClick={() => {
                props.onCopyText('qr-account', props.orderData.qrAccount ?? '');
              }}
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 py-3">
        <span className="text-gm-ink-muted">Số tiền</span>
        <div className="inline-flex items-center justify-end gap-2">
          <span className="font-semibold text-gm-ink tabular-nums">
            {formatCurrencyVnd(props.orderData.amountVnd)}
          </span>
          {props.copiedField === 'qr-amount' && <Badge variant="primary">Đã chép</Badge>}
          <IconButton
            icon="copy"
            size="sm"
            variant="neutral"
            label="Sao chép số tiền"
            onClick={() => {
              props.onCopyText('qr-amount', String(props.orderData.amountVnd));
            }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 py-3">
        <span className="text-gm-ink-muted">Nội dung chuyển khoản</span>
        <div className="inline-flex min-w-0 items-center justify-end gap-2">
          <span className="text-right font-semibold break-all text-gm-primary-ink">
            {props.orderData.transferContent}
          </span>
          {props.copiedField === 'qr-content' && <Badge variant="primary">Đã chép</Badge>}
          <IconButton
            icon="copy"
            size="sm"
            variant="neutral"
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
 * Renders the 3-step live payment reconciliation indicator below the QR box.
 *
 * @returns Compact reconciliation progress steps.
 */
const ReconciliationStepsList = () => (
  <div className="flex flex-col gap-3 border-y border-gm-outline py-4">
    <div className="flex items-center gap-3.5">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gm-primary text-white">
        <CheckIcon size={14} />
      </span>
      <span className="flex-1 text-sm font-medium text-gm-ink sm:text-base">Khởi tạo đơn hàng</span>
    </div>

    <div className="flex items-center gap-3.5">
      <span className="h-7 w-7 shrink-0 animate-pulse rounded-full bg-gm-primary-soft ring-2 ring-gm-primary/30 motion-reduce:animate-none" />
      <span className="flex-1 text-sm font-semibold text-gm-ink sm:text-base">
        Đối soát giao dịch
      </span>
    </div>

    <div className="flex items-center gap-3.5">
      <span className="h-7 w-7 shrink-0 rounded-full bg-gm-outline" />
      <span className="flex-1 text-sm font-medium text-gm-ink-muted sm:text-base">
        Xác thực thanh toán
      </span>
    </div>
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
  onReconcileNow: () => void;
  onRegenerateQr: () => void;
  onGoManageSubscription: () => void;
}) => {
  if (props.isLoadingQr && !props.orderData) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-gm-outline bg-gm-canvas px-6 py-12 text-center">
        <div className="h-56 w-56 animate-pulse rounded-2xl bg-gm-outline motion-reduce:animate-none sm:h-64 sm:w-64" />
        <p className="text-base font-semibold text-gm-ink-muted">
          Đang khởi tạo mã QR thanh toán...
        </p>
      </div>
    );
  }

  if (props.orderData && isTerminalFailureStatus(props.orderData.orderStatus)) {
    return (
      <InlineAlert
        variant="error"
        title={`Đơn thanh toán không còn hiệu lực (${props.orderData.orderStatus})`}
        message="Đơn hiện tại đã hết hạn hoặc bị hủy. Bạn có thể quay lại tạo đơn mới để thanh toán."
        actionLabel="Tạo lại mã QR"
        onActionClick={props.onRegenerateQr}
      />
    );
  }

  if (props.orderData) {
    return (
      <>
        <div className="flex flex-col items-center gap-6 rounded-2xl border border-gm-outline bg-gm-canvas p-5 sm:p-6 md:flex-row md:items-center lg:gap-7">
          <DynamicOrderQrBox
            qrCodeUrl={props.orderData.qrCodeUrl}
            ariaLabel="Mã thanh toán VietQR"
          />
          <QrTransferDetailsList
            orderData={props.orderData}
            copiedField={props.copiedField}
            onCopyText={props.onCopyText}
          />
        </div>

        <ReconciliationStepsList />

        <InlineAlert
          variant="info"
          message="Quét đúng mã QR hoặc nhập chính xác mã đơn trong nội dung chuyển khoản để hệ thống đối soát tức thì."
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="secondary"
            size="md"
            isLoading={props.isReconciling}
            leftIcon={<AppIcon name="refresh" size={18} />}
            onClick={props.onReconcileNow}
          >
            Kiểm tra ngay
          </Button>

          <Link
            href="/trang-chu"
            className="inline-flex h-11 items-center justify-center rounded-full bg-gm-primary px-6 text-sm font-bold text-white transition-colors hover:bg-gm-primary-hover"
          >
            Về trang chủ
          </Link>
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
      <Button
        variant="primary"
        size="md"
        leftIcon={<AppIcon name="refresh" size={17} />}
        onClick={props.onRegenerateQr}
      >
        Tạo lại mã QR
      </Button>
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
  onReconcileNow: () => void;
  onRegenerateQr: () => void;
  onGoManageSubscription: () => void;
}) => (
  <Card as="section" radius="lg" padding="lg" className="flex min-w-0 flex-col gap-6 lg:col-span-7">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-semibold tracking-tight text-gm-ink sm:text-2xl">
        Quét mã để thanh toán
      </h2>

      {props.orderData && (
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-semibold text-gm-ink-muted">
            {`Mã đơn ${props.orderData.orderCode}`}
          </span>
          <OrderExpiryCountdown
            expiresAt={props.orderData.expiresAt}
            formatLabel={(mmSs) => `Còn ${mmSs}`}
            expiredLabel="Hết hạn QR"
          />
        </div>
      )}
    </div>

    <CheckoutQrCardBody
      orderData={props.orderData}
      isLoadingQr={props.isLoadingQr}
      isReconciling={props.isReconciling}
      isPlanAlreadyActive={props.isPlanAlreadyActive}
      copiedField={props.copiedField}
      onCopyText={props.onCopyText}
      onReconcileNow={props.onReconcileNow}
      onRegenerateQr={props.onRegenerateQr}
      onGoManageSubscription={props.onGoManageSubscription}
    />
  </Card>
);
