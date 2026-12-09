# 🎁 GiftMatch Web — Web Client & Admin Portal

> **GiftMatch Web** là ứng dụng web chính thức của nền tảng gợi ý quà tặng thông minh **GiftMatch**, phục vụ đồng thời **Người dùng cuối (Web Client)**, **Quản trị viên (Admin Portal — 21 màn hình quản trị)** và **Trang chia sẻ Wishlist công khai (`/w/[token]`)**. Toàn bộ yêu cầu dữ liệu đều đi tập trung qua **API Gateway (`:8080/api/v1/*`)**.

---

## 🛠️ Công Nghệ Sử Dụng (Tech Stack)

- **Framework:** [Next.js 16.4](https://nextjs.org/) (App Router phẳng, Turbopack, React Compiler, Standalone Docker Output)
- **UI & Styling:** [React 19.2](https://react.dev/), TypeScript 7, [Tailwind CSS v4](https://tailwindcss.com/)
- **State Management:** [Redux Toolkit](https://redux-toolkit.js.org/) (`@reduxjs/toolkit`, `react-redux`)
- **HTTP Client:** [Axios](https://axios-http.com/) (`src/libs/AxiosClient.ts` chuẩn hóa response envelope & lỗi `ApiError`)
- **Form & Validation:** [React Hook Form](https://react-hook-form.com/) + [Zod v4](https://zod.dev/) + `@t3-oss/env-nextjs`
- **Xác thực & Bảo vệ Route:** JWT Cookie (`auth_token` qua `src/libs/AuthCookie.ts` & Edge Middleware `src/proxy.ts`) + **Google OAuth** (`NEXT_PUBLIC_GOOGLE_CLIENT_ID`) kết nối API Gateway Backend
- **Giám sát & Logging:** [Sentry](https://sentry.io/) (`@sentry/nextjs`), [LogTape](https://logtape.org/) (`@logtape/logtape`)
- **Kiểm thử, UI Docs & Chất lượng Code:** [Vitest 4](https://vitest.dev/), [Playwright](https://playwright.dev/), [Storybook 10](https://storybook.js.org/), [Ultracite](https://ultracite.dev/) + [Oxlint](https://oxc.rs/) + Oxfmt, [Knip](https://knip.dev/), [Lefthook](https://github.com/evilmartians/lefthook), [Commitlint](https://commitlint.js.org/)

---

## 🚀 Hướng Dẫn Cài Đặt & Chạy Dự Án

### 1. Yêu cầu môi trường
- **Node.js:** phiên bản `>= 24.x` (kiểm tra bằng `node -v`)
- **Trình quản lý gói:** `npm` (dự án khóa phiên bản bằng `package-lock.json`)

### 2. Cài đặt thư viện
```bash
git clone https://github.com/khaphong229/gift-match-web.git
cd gift-match-web
npm install
```

### 3. Cấu hình biến môi trường (`.env.local`)
Tạo file `.env.local` (hoặc `.env`) tại thư mục gốc dự án với nội dung sau:

```env
# URL ứng dụng Frontend
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Cách 1 (Mặc định): Kết nối API Gateway Backend chạy ở máy local (:8080)
NEXT_PUBLIC_API_GATEWAY_URL=http://localhost:8080/api/v1
API_GATEWAY_URL=http://localhost:8080

# Cách 2 (Dev nhanh không cần bật Docker/Backend local): Trỏ thẳng tới API Gateway trên môi trường Server từ xa
# NEXT_PUBLIC_API_GATEWAY_URL=https://gateway.giftmatch.io.vn/api/v1
# API_GATEWAY_URL=https://gateway.giftmatch.io.vn

# Google OAuth (Tùy chọn — cần khi test tính năng Đăng nhập bằng Google)
NEXT_PUBLIC_GOOGLE_CLIENT_ID=

# Mức ghi log phía client (error | info | debug | warning | trace | fatal)
NEXT_PUBLIC_LOGGING_LEVEL=info

# Biến bắt buộc trong schema kiểm tra môi trường gốc src/libs/Env.ts
# (Giữ nguyên giá trị placeholder khi chạy local để tránh lỗi validate Zod lúc khởi động)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_placeholder
CLERK_SECRET_KEY=sk_test_placeholder
```

> **Giải thích kết nối API Gateway:**
> - `NEXT_PUBLIC_API_GATEWAY_URL` được dùng bởi `AxiosClient` cho các lời gọi API nghiệp vụ.
> - `API_GATEWAY_URL` (chỉ nhập origin, không kèm `/api/v1`) được dùng bởi Next.js Rewrites trong `next.config.ts` để tự động proxy `/api/*` → `<API_GATEWAY_URL>/api/v1/*`.
> - Nếu bạn **chỉ code giao diện Frontend**, hãy dùng **Cách 2** (`https://gateway.giftmatch.io.vn/api/v1`) để làm việc ngay với dữ liệu thật mà không cần bật Backend hay Docker trên máy.
> - Nếu kết nối **Backend Local (Cách 1)**, hãy khởi động API Gateway bên repo `gift-match-back-end` bằng `npm run start:gateway:dev` (hoặc chạy toàn hệ thống bằng `docker compose up --build`).

### 4. Khởi chạy Dev Server
```bash
npm run dev
```

Mở trình duyệt tại **[http://localhost:3000](http://localhost:3000)**:
- Khi **chưa đăng nhập**: hiển thị Landing Page (`/`) và cho phép vào các trang xác thực (`/dang-nhap`, `/dang-ky`, `/quen-mat-khau`, `/password-change`) hoặc link Wishlist công khai (`/w/[token]`).
- Sau khi **đăng nhập**: Middleware `src/proxy.ts` tự động điều hướng về trang chủ người dùng (`/trang-chu`) và mở khóa toàn bộ phân hệ khách hàng / quản trị.

### 5. Chạy bằng Docker Compose (Production / Standalone)
```bash
docker compose up -d --build
```
- Container chạy ở cổng `3000` (có thể đổi qua `FRONTEND_PORT`).
- Mặc định trong Docker, frontend gọi API Gateway trên máy host qua `DOCKER_API_GATEWAY_URL=http://host.docker.internal:8080`.

---

## 💻 Danh Sách Lệnh Thường Dùng (`package.json`)

| Lệnh (`npm run ...`) | Mô tả chức năng |
| :--- | :--- |
| **`dev`** | Khởi chạy máy chủ phát triển Next.js (Turbopack hot reload) |
| **`build`** / **`build-local`** | Build bản production của Next.js |
| **`start`** | Khởi chạy server production sau khi build |
| **`lint`** | Kiểm tra quy tắc code, định dạng và type-aware lint (`ultracite` + Oxlint/Oxfmt) |
| **`lint:fix`** | Tự động format và sửa các lỗi lint có thể tự động khắc phục |
| **`check:types`** | Kiểm tra toàn bộ kiểu dữ liệu TypeScript (`tsc --noEmit`) |
| **`check:deps`** | Phát hiện dependencies, export hoặc file dư thừa (`knip`) |
| **`test`** | Chạy toàn bộ Unit Test bằng Vitest 4 |
| **`test:e2e`** | Chạy kiểm thử End-to-End bằng Playwright |
| **`storybook`** | Mở Storybook UI Component Explorer tại cổng `6006` |
| **`build-storybook`** | Build bản tĩnh tài liệu Storybook |
| **`analyze`** | Phân tích kích thước bundle Next.js |
| **`clean`** | Xóa cache và thư mục build (`.next`, `out`, `coverage`) |

---

## 📐 Kiến Trúc Dự Án (Feature-Based Modular Architecture)

Dự án tuân thủ mô hình **Feature-Based Modular Architecture** kết hợp **Flat App Router** (đường dẫn tiếng Việt chuẩn SEO, không dùng tiền tố `[locale]`) và **luồng dữ liệu 1 chiều**:

```text
App Router Page (Server Component — SEO & Layout)
  └──► Feature Client Component ('use client')
        └──► Redux Async Thunk (src/features/*/slices)
              └──► Feature API Service (src/libs/AxiosClient.ts)
                    └──► API Gateway (:8080/api/v1/*)
```

### Cấu trúc Thư mục Thực tế

```text
gift-match-web/
├── docs/                           # Tài liệu quy chuẩn code, thiết kế & UI dùng chung
├── public/                         # Tài nguyên tĩnh (Mascot GiGi, favicon, OG images)
├── tests/                          # Bộ test tích hợp (integration) & E2E (Playwright)
├── src/
│   ├── app/                        # Hệ thống định tuyến phẳng (App Router)
│   │   ├── (client)/               # 20+ màn hình người dùng cuối:
│   │   │                           #   /, /trang-chu, /goi-y-qua, /kham-pha, /kho-qua,
│   │   │                           #   /nguoi-nhan, /lich, /danh-sach-uoc, /vi-xu,
│   │   │                           #   /doi-voucher, /kho-voucher, /goi-cao-cap,
│   │   │                           #   /quan-ly-goi, /thanh-toan, /thong-bao, /tai-khoan
│   │   ├── (auth)/                 # Xác thực: /dang-nhap, /dang-ky, /quen-mat-khau, /password-change
│   │   ├── (admin)/                # Admin Portal (21 màn hình /admin/*):
│   │   │                           #   users, products, discovery, tags-meanings, affiliate-stats,
│   │   │                           #   matching, notification-logs, subscription-plans, payments,
│   │   │                           #   wallets, wallet/ledger, withdrawals, withdrawal-settings,
│   │   │                           #   banks, coin-settings, coin-conversion-rules, lucky-spin,
│   │   │                           #   reward-videos, referrals, vouchers
│   │   └── w/[token]/              # Trang Wishlist chia sẻ công khai (không cần đăng nhập)
│   ├── features/                   # 17 module nghiệp vụ độc lập (+ module mẫu counter)
│   │   ├── auth/                   # Đăng nhập, đăng ký, OTP, Google OAuth, quên/đổi mật khẩu
│   │   ├── landing/ · home/        # Trang đích & bảng tin trang chủ người dùng
│   │   ├── catalog/ · matching/    # Kho quà đa sàn, bộ lọc & trợ lý AI gợi ý quà GiGi
│   │   ├── recipient/ · wishlist/  # Quản lý người nhận quà & danh sách ước chia sẻ
│   │   ├── calendar/ · notification/ # Lịch Âm/Dương, đồng bộ sinh nhật & trung tâm thông báo
│   │   ├── billing/ · wallet/      # Nâng cấp gói VIP payOS/VietQR, ví xu, điểm danh, quay thưởng, đổi voucher, rút tiền
│   │   ├── profile/ · files/       # Hồ sơ cá nhân & tải ảnh đại diện
│   │   ├── admin/ · admin-users/ · admin-matching/ · admin-billing/ # Phân hệ Quản trị viên
│   │   └── counter/                # Module mẫu Redux Toolkit & Async Thunk
│   ├── components/                 # UI dùng chung: ui/, admin/, user/, icons/
│   ├── libs/                       # AxiosClient.ts, AuthCookie.ts, Env.ts, Logger.ts, ReminderApiUrl.ts
│   ├── stores/                     # Redux Toolkit Root Store, Typed Hooks & StoreProvider
│   ├── validations/                # Zod v4 schemas kiểm tra form
│   ├── types/ · utils/ · styles/   # Kiểu dùng chung, hàm tiện ích & Tailwind CSS v4 (global.css)
│   └── proxy.ts                    # Edge Middleware kiểm soát JWT Cookie & điều hướng route
├── docker-compose.yaml             # Cấu hình Docker Production/Standalone (GHCR)
├── next.config.ts                  # Cấu hình Next.js, API Gateway Rewrites, Image domains & Sentry
└── package.json
```

---

## 📝 Quy Chuẩn Code, Git Commit & Tài Liệu Kỹ Thuật

### Quy tắc cốt lõi khi phát triển
- **Named Exports:** Ưu tiên `export const ...`; chỉ dùng `export default` cho Next.js `page.tsx`, `layout.tsx` và `proxy.ts`.
- **Absolute Imports:** Dùng alias `@/...` khi import chéo giữa các thư mục.
- **TypeScript nghiêm ngặt:** Không dùng `any`; validate toàn bộ biến môi trường qua `src/libs/Env.ts` (không đọc thẳng `process.env` trong component/service).
- **React 19 Compiler:** Không bọc `useMemo` / `useCallback` thủ công không cần thiết.
- **API tập trung:** Mọi lời gọi API nghiệp vụ phải đi qua `axiosClient` (`src/libs/AxiosClient.ts`) tới API Gateway.

### Quy chuẩn Commit (Lefthook + Commitlint)
Dự án tự động kiểm tra trước khi commit (`lefthook`: chạy `ultracite fix --type-aware --type-check`, `knip` và `commitlint`). Commit message tuân thủ **Conventional Commits** (chữ thường, không dấu chấm cuối):

```bash
git commit -m "feat: add wishlist share link copy button"
git commit -m "fix(matching): surface api errors instead of mock fallback"
```

- `feat` (tính năng mới) · `fix` (sửa lỗi) · `style` (giao diện/CSS) · `refactor` (tái cấu trúc) · `docs` (tài liệu) · `test` (kiểm thử) · `chore` (cấu hình/thư viện).

### Tài liệu hướng dẫn chi tiết
1. 📘 **[`docs/huong-dan-code.md`](./docs/huong-dan-code.md)** — Quy chuẩn kiến trúc & khuôn mẫu 6 bước tạo một feature mới.
2. 🎨 **[`docs/huong-dan-design.md`](./docs/huong-dan-design.md)** — Hệ thống màu sắc, typography và quy tắc thiết kế giao diện GiftMatch.
3. 🧩 **[`docs/component-chung.md`](./docs/component-chung.md)** — Danh mục & hướng dẫn tái sử dụng các UI Component dùng chung.

---

© 2026 GiftMatch. All rights reserved.
