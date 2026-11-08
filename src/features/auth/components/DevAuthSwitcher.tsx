'use client';

import { useState } from 'react';
import { useAuth } from '@/features/auth/hooks/useAuth';

/**
 * Floating developer helper widget allowing teammates to quickly toggle
 * authentication states, test guest vs member views, and adjust mock coin balances.
 *
 * @returns Floating testing switcher bar.
 */
export const DevAuthSwitcher = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  const { isAuthenticated, user, toggleAuth, addCoins } = useAuth();

  return (
    <div className="fixed right-4 bottom-20 z-50 flex flex-col items-end gap-2 sm:bottom-4">
      {isExpanded && (
        <div className="flex flex-col gap-2.5 rounded-2xl border border-[#DAD6CE] bg-white p-4 shadow-2xl transition-all">
          <div className="flex items-center justify-between gap-4 border-b border-[#E2DED6] pb-2">
            <span className="text-xs font-black text-[#1C1F26]">🛠️ DEV AUTH SIMULATOR</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                isAuthenticated ? 'bg-[#E2F1EE] text-[#0E7C6B]' : 'bg-[#FEECEC] text-[#E5484D]'
              }`}
            >
              {isAuthenticated ? 'Đã đăng nhập' : 'Chưa đăng nhập'}
            </span>
          </div>

          {isAuthenticated && user && (
            <div className="flex flex-col gap-1 text-xs text-[#5B6170]">
              <p>
                Thành viên: <strong className="text-[#1C1F26]">{user.name}</strong>
              </p>
              <p>
                Số dư:{' '}
                <strong className="text-[#0E7C6B]">{user.coinBalance.toLocaleString()} Xu</strong>
              </p>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={toggleAuth}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold text-white transition-opacity hover:opacity-90 ${
                isAuthenticated ? 'bg-[#E5484D]' : 'bg-[#0E7C6B]'
              }`}
            >
              {isAuthenticated ? 'Chuyển sang Khách' : 'Đăng nhập Giả lập'}
            </button>

            {isAuthenticated && (
              <button
                type="button"
                onClick={() => {
                  addCoins(100);
                }}
                className="rounded-xl border border-[#DAD6CE] bg-[#F7F5F0] px-3 py-1.5 text-xs font-bold text-[#1C1F26] hover:bg-[#EFECE6]"
              >
                +100 Xu
              </button>
            )}
          </div>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => {
          setIsExpanded(!isExpanded);
        }}
        className="flex items-center gap-1.5 rounded-full border border-[#DAD6CE] bg-[#1C1F26] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-lg transition-transform hover:scale-105"
        title="Công cụ giả lập đăng nhập cho Developer"
      >
        <span className="h-2 w-2 animate-pulse rounded-full bg-[#0E7C6B]" />
        <span>Mock Auth: {isAuthenticated ? 'User' : 'Guest'}</span>
      </button>
    </div>
  );
};
