'use client';

import React, { useState } from 'react';

type ConfirmDeleteButtonProps = {
  isDeleting: boolean;
  confirmText: string;
  ariaLabel: string;
  className: string;
  children: React.ReactNode;
  onConfirm: () => void;
};

/**
 * Nút xóa hai bước: bấm lần đầu hiện xác nhận ngay tại chỗ, bấm "Xóa" mới thực hiện.
 * @param props - Trạng thái xóa, nội dung xác nhận và nút kích hoạt
 * @returns Nút xóa hoặc hộp xác nhận nội tuyến
 */
export const ConfirmDeleteButton: React.FC<ConfirmDeleteButtonProps> = (props) => {
  const [isConfirming, setIsConfirming] = useState<boolean>(false);

  if (props.isDeleting) {
    return <span className="text-[11px] font-semibold text-[#D9381E]">Đang xóa...</span>;
  }

  if (isConfirming) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F8D0C8] bg-[#FDEEEB] py-1 pr-1 pl-3 text-[11px] text-[#964B3E]">
        <span className="whitespace-normal">{props.confirmText}</span>
        <button
          type="button"
          onClick={() => {
            setIsConfirming(false);
            props.onConfirm();
          }}
          className="rounded-full bg-[#D9381E] px-2.5 py-0.5 font-bold text-white hover:bg-[#B92F18]"
        >
          Xóa
        </button>
        <button
          type="button"
          onClick={() => {
            setIsConfirming(false);
          }}
          className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-[#4B5563] hover:bg-[#F9F8F5]"
        >
          Hủy
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      title={props.ariaLabel}
      aria-label={props.ariaLabel}
      onClick={() => {
        setIsConfirming(true);
      }}
      className={props.className}
    >
      {props.children}
    </button>
  );
};
