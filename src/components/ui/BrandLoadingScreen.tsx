import { GigiMark } from '@/components/icons';

const toneStyles = {
  admin: {
    page: 'bg-[#F4F2EB]',
    dot: 'bg-gm-primary',
    tag: 'Admin Portal',
  },
  client: {
    page: 'bg-[#FCF9F2]',
    dot: 'bg-[#EF6B5B]',
    tag: null,
  },
};

/**
 * Màn hình chờ toàn trang có logo GiftMatch, vòng tròn tự điền và chấm nhảy.
 *
 * @param props - Thông điệp hiển thị và tông màu (`admin` hoặc `client`).
 * @returns Màn hình loading toàn trang.
 */
export const BrandLoadingScreen = (props: { message: string; tone?: 'admin' | 'client' }) => {
  const style = toneStyles[props.tone ?? 'client'];

  return (
    <div
      className={`flex min-h-screen w-full animate-gm-fade-in items-center justify-center motion-reduce:animate-none ${style.page}`}
    >
      <output aria-live="polite" className="flex flex-col items-center">
        <div className="relative flex h-28 w-28 items-center justify-center">
          <svg viewBox="0 0 112 112" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle
              cx="56"
              cy="56"
              r="53"
              fill="none"
              stroke="#EF6B5B"
              strokeOpacity="0.15"
              strokeWidth="4"
            />
            <circle
              cx="56"
              cy="56"
              r="53"
              fill="none"
              stroke="#EF6B5B"
              strokeWidth="4"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray="100"
              className="animate-gm-ring-fill motion-reduce:animate-none motion-reduce:[stroke-dashoffset:0]"
            />
          </svg>
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white">
            <GigiMark size={46} className="animate-gm-mascot-ready motion-reduce:animate-none" />
          </div>
        </div>

        <div className="mt-6 flex items-baseline gap-2">
          <span className="text-xl font-black tracking-tight text-[#23272D]">GiftMatch</span>
          {style.tag && (
            <span className="text-[10px] font-extrabold tracking-widest text-[#EF6B5B] uppercase">
              {style.tag}
            </span>
          )}
        </div>

        <div className="mt-2 flex items-center gap-2 text-sm font-medium text-[#5B6170]">
          <span>{props.message}</span>
          <span className="flex items-end gap-1 pb-0.5" aria-hidden="true">
            <span
              className={`h-1.5 w-1.5 animate-bounce rounded-full [animation-delay:-0.3s] ${style.dot}`}
            />
            <span
              className={`h-1.5 w-1.5 animate-bounce rounded-full [animation-delay:-0.15s] ${style.dot}`}
            />
            <span className={`h-1.5 w-1.5 animate-bounce rounded-full ${style.dot}`} />
          </span>
        </div>
      </output>
    </div>
  );
};
