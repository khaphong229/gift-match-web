# 🎁 GiftMatch Web — Nền Tảng Gợi Ý Quà Tặng Có Ý Nghĩa

> **GiftMatch** là ứng dụng web thông minh giúp người dùng lựa chọn, tìm kiếm và lên lịch tặng quà cá nhân hóa theo từng dịp, đối tượng, sở thích và ngân sách. Hệ thống tích hợp trợ lý gợi ý quà tặng, quản lý lịch Âm/Dương lịch và hệ thống gắn kết người dùng bằng Coin.

---

## 🛠️ Công Nghệ Sử Dụng (Tech Stack)

* **Framework:** [Next.js 16](https://nextjs.org/) (App Router, Turbopack)
* **UI & Styling:** [React 19](https://react.dev/), [Tailwind CSS v4](https://tailwindcss.com/)
* **State Management:** [Redux Toolkit](https://redux-toolkit.js.org/)
* **HTTP Client:** [Axios](https://axios-http.com/)
* **Form & Validation:** [React Hook Form](https://react-hook-form.com/) + [Zod v4](https://zod.dev/)
* **Đa ngôn ngữ (i18n):** [next-intl](https://next-intl-docs.vercel.app/) (Hỗ trợ: `vi`, `en`, `fr`)
* **Xác thực (Auth):** [Clerk Authentication](https://clerk.com/)
* **Kiểm thử & Linter:** [Vitest](https://vitest.dev/), [Playwright](https://playwright.dev/), [Ultracite](https://ultracite.dev/), [Lefthook](https://github.com/evilmartians/lefthook), [Commitlint](https://commitlint.js.org/)

---

## 🚀 Hướng Dẫn Cài Đặt & Chạy Dự Án

### 1. Yêu cầu môi trường
* **Node.js:** phiên bản `24.x` trở lên (hoặc [Bun](https://bun.sh/))
* **Trình quản lý gói:** `bun` (khuyên dùng) hoặc `npm` / `pnpm`

### 2. Cài đặt các thư viện (Dependencies)
Clone dự án về máy và mở terminal tại thư mục gốc:

```bash
# Cài đặt bằng bun (khuyên dùng)
bun install

# Hoặc cài đặt bằng npm
npm install
```

### 3. Cấu hình biến môi trường (`.env`)
Tạo file `.env` tại thư mục gốc dựa trên mẫu `.env.example`:

```env
# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000

# API Gateway URL (GiftMatch backend)
# Chỉ nhập origin, không thêm /api hoặc /api/v1; Next.js tự proxy các request /api/*.
API_GATEWAY_URL=http://localhost:8080

# Clerk Authentication (Lấy từ dashboard Clerk)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

### 4. Khởi chạy môi trường phát triển (Dev Server)

Đảm bảo API Gateway backend đang chạy tại `http://localhost:8080` trước khi gọi API.
Trong thư mục `gift-match-back-end`, chạy `npm run start:dev` để khởi động gateway;
các microservice tương ứng cũng cần được chạy để xử lý request.
Khi chạy frontend trong Docker, mặc định gateway được truy cập qua
`http://host.docker.internal:8080`; có thể đổi bằng biến `DOCKER_API_GATEWAY_URL`.

```bash
# Khởi chạy bằng bun
bun run dev

# Hoặc bằng npm
npm run dev
```

Mở trình duyệt và truy cập: **`http://localhost:3000`** (hệ thống sẽ tự động điều hướng sang ngôn ngữ mặc định `/vi`).

---

## 💻 Danh Sách Lệnh Thường Dùng (Scripts)

| Lệnh (`bun run ...` hoặc `npm run ...`) | Mô tả chức năng |
| :--- | :--- |
| **`dev`** | Khởi chạy máy chủ phát triển (Hot reload) |
| **`build-local`** | Kiểm tra build production của Next.js |
| **`check:types`** | Kiểm tra toàn bộ lỗi kiểu dữ liệu TypeScript (`tsc`) |
| **`lint`** | Kiểm tra định dạng code và quy tắc linter (`ultracite`) |
| **`lint:fix`** | Tự động định dạng và sửa các lỗi linter có thể tự fix |
| **`check:deps`** | Kiểm tra thư viện hoặc file không còn sử dụng (`knip`) |
| **`check:i18n`** | Kiểm tra tính đầy đủ của các khóa đa ngôn ngữ trong `locales/` |
| **`test`** | Chạy toàn bộ bộ kiểm thử Unit Test (Vitest) |

---

## 📐 Kiến Trúc Dự Án & Hướng Dẫn Dành Cho Team

Dự án áp dụng mô hình **Feature-Based Modular Architecture** (Kiến trúc phân tầng theo tính năng):

* **`src/app/[locale]/`**: Phụ trách Routing, SEO Metadata, Layouts lồng nhau và kích hoạt đa ngôn ngữ. Tuyệt đối không chứa logic nghiệp vụ.
* **`src/features/<feature-name>/`**: Chứa trọn vẹn nghiệp vụ của từng tính năng:
  * `types/`: Khai báo kiểu dữ liệu và payloads.
  * `services/`: Giao tiếp API qua `axiosClient`.
  * `slices/`: Quản lý Redux state và `createAsyncThunk`.
  * `components/`: Các giao diện UI nội bộ của tính năng.
* **`src/components/`**: Các UI Component dùng chung (Button, Header, Modal,...).
* **`src/locales/`**: Nơi lưu trữ từ điển đa ngôn ngữ (`vi.json`, `en.json`, `fr.json`).

> 📖 **Xem hướng dẫn chi tiết:** Đọc ngay file **[`docs/huong-dan-code.md`](docs/huong-dan-code.md)** để nắm rõ quy tắc code, khuôn mẫu 6 bước tạo feature mới và quy định viết Git Commit (Conventional Commits) trước khi tạo Pull Request.

---

## 📝 Quy Định Commit (Conventional Commits)

Dự án có cài đặt kiểm tra commit tự động (`commitlint`). Tin nhắn commit phải tuân thủ cú pháp:

```bash
git commit -m "type: mô tả ngắn gọn"
```

* `feat:` Tính năng mới (vd: `feat: add recipient form component`)
* `fix:` Sửa lỗi (vd: `fix: resolve lunar calendar date bug`)
* `chore:` Cấu hình, cài package, setup nền tảng (vd: `chore: update dependencies`)
* `docs:` Viết hoặc sửa tài liệu (vd: `docs: update readme guide`)
* `style:` Chỉnh sửa giao diện, Tailwind CSS (vd: `style: adjust spacing in gift card`)
* `test:` Thêm hoặc sửa Unit Test (vd: `test: add recipient validation tests`)

---

© 2026 GiftMatch Team. All rights reserved.
