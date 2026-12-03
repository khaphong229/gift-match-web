import { SignOutButton } from '@clerk/nextjs';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BaseTemplate } from '@/templates/BaseTemplate';

export function generateMetadata(): Metadata {
  return {
    title: 'Bảng điều khiển',
    description: 'Quản lý tài khoản và dữ liệu cá nhân của bạn.',
  };
}

export default function DashboardLayout(props: { children: React.ReactNode }) {
  return (
    <BaseTemplate
      leftNav={
        <>
          <li>
            <Link href="/dashboard/" className="border-none text-[#7D828A] hover:text-[#23272D]">
              Tổng quan
            </Link>
          </li>
          <li>
            <Link
              href="/dashboard/nguoi-nhan/"
              className="border-none text-[#7D828A] hover:text-[#23272D]"
            >
              Người nhận quà
            </Link>
          </li>
          <li>
            <Link
              href="/dashboard/user-profile/"
              className="border-none text-[#7D828A] hover:text-[#23272D]"
            >
              Tài khoản của tôi
            </Link>
          </li>
        </>
      }
      rightNav={
        <li>
          <SignOutButton>
            <button className="border-none text-[#7D828A] hover:text-[#23272D]" type="button">
              Đăng xuất
            </button>
          </SignOutButton>
        </li>
      }
    >
      {props.children}
    </BaseTemplate>
  );
}
