/**
 * Cụm chữ "Hỏi GiGi" có animation kết hợp A + C:
 * ánh sắc ấm san hô – mật ong, làn sóng nảy từng chữ định kỳ, nét gạch chân vàng vẽ tay và sao nhỏ lấp lánh.
 */

type AnimatedCharItem = {
  id: string;
  char: string;
  letterOrder: number;
};

const ASK_GIGI_CHARS: readonly AnimatedCharItem[] = [
  { id: 'h', char: 'H', letterOrder: 0 },
  { id: 'o', char: 'ỏ', letterOrder: 1 },
  { id: 'i1', char: 'i', letterOrder: 2 },
  { id: 'sp', char: '\u00A0', letterOrder: -1 },
  { id: 'g1', char: 'G', letterOrder: 3 },
  { id: 'i2', char: 'i', letterOrder: 4 },
  { id: 'g2', char: 'G', letterOrder: 5 },
  { id: 'i3', char: 'i', letterOrder: 6 },
];

/**
 * Hiển thị cụm tiêu đề nổi bật "Hỏi GiGi" với hiệu ứng sóng chữ ấm áp và nét gạch chân vàng vẽ tay.
 *
 * @returns Phần tử inline-block chứa chữ chuyển động cùng bản văn đầy đủ cho trình đọc màn hình.
 */
export const AskGigiAnimatedText = () => (
  <span className="relative inline-block">
    <span className="sr-only">Hỏi GiGi</span>
    <span aria-hidden="true" className="relative inline-block pr-3 pb-1.5">
      {ASK_GIGI_CHARS.map((item) =>
        item.letterOrder < 0 ? (
          <span key={item.id}>{item.char}</span>
        ) : (
          <span
            key={item.id}
            className="gm-ask-gigi-char"
            style={{ animationDelay: `${item.letterOrder * 65}ms` }}
          >
            {item.char}
          </span>
        ),
      )}

      {/* Nét bút cong màu vàng mật ong tự vẽ dưới chân chữ */}
      <svg
        viewBox="0 0 220 16"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-3.5 w-full overflow-visible"
      >
        <path
          d="M4 11 C 62 3, 138 15, 214 6"
          fill="none"
          stroke="#F2B544"
          strokeWidth="5"
          strokeLinecap="round"
          className="gm-ask-gigi-underline"
        />
      </svg>

      {/* Ngôi sao nhỏ lấp lánh góc trên phải */}
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        className="gm-gigi-twinkle pointer-events-none absolute top-0 right-0"
      >
        <path d="M12 2 Q12 12 22 12 Q12 12 12 22 Q12 12 2 12 Q12 12 12 2Z" fill="#F2B544" />
      </svg>
    </span>
  </span>
);
