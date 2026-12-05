import { AppConfig } from '@/utils/AppConfig';
import { Sponsors } from './Sponsors';

export const Hello = () => (
  <>
    <p>{`👋 Xin chào ${AppConfig.name}!`}</p>
    <p>
      {
        'Cần thêm tính năng nâng cao? Đa tổ chức, phân quyền, Shadcn UI, oRPC, thanh toán Stripe. Tham khảo '
      }
      <a
        className="text-[#EF6B5B] hover:border-b-2 hover:border-[#EF6B5B]"
        href="https://nextjs-boilerplate.com/pro-saas-starter-kit"
      >
        Next.js Boilerplate Pro
      </a>
      .
    </p>
    <p>
      {'Hoặc sử dụng hệ thống xác thực tự chủ (Better Auth)? Tham khảo '}
      <a
        className="text-[#EF6B5B] hover:border-b-2 hover:border-[#EF6B5B]"
        href="https://nextjs-boilerplate.com/nextjs-saas-starter-kit"
      >
        Next.js Boilerplate Plus
      </a>
      .
    </p>
    <Sponsors />
  </>
);
