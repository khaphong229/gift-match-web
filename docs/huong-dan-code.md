# 📘 Quy Chuẩn Kiến Trúc & Hướng Dẫn Code Frontend

> **Dành cho:** Toàn bộ thành viên Frontend Team  
> **Tech Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Redux Toolkit · Axios (API Gateway :8080/api/v1) · Zod · next-intl

---

## 1. Kiến Trúc Frontend (Architecture Overview)

Dự án áp dụng mô hình **Feature-Based Architecture (Kiến trúc hướng tính năng)** kết hợp với **Next.js App Router (Server/Client Separation)** và **Unidirectional Data Flow (Luồng dữ liệu một chiều)**:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                            Next.js App Router                               │
│  Page (Server Component) ──► Điều phối Route phẳng, SEO Metadata            │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │ render
┌──────────────────────────────────────▼──────────────────────────────────────┐
│                     Feature Module (Client Components)                      │
│                                                                             │
│   [UI Component] ◄────────(useAppSelector)────────┐                         │
│          │                                        │                         │
│          ▼ dispatch                               │                         │
│   [Async Thunk] ──► [API Service] ──► [API Gateway :8080/api/v1] ──► Backend│
│          │                                        │                         │
│          ▼ fulfilled / rejected                   │                         │
│   [Slice Reducer] ──► [Redux Store State] ────────┘                         │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 3 Trụ Cột Chính:
1. **Vertical Slicing (Feature-Based):** Mỗi tính năng nghiệp vụ nằm trọn trong 1 thư mục riêng tại `src/features/<tên-feature>/`. Dev làm feature nào chỉ code trong feature đó, không đụng chạm chéo, tránh tối đa xung đột Git.
2. **Server & Client Separation:** 
   - **Page (Server Component):** Chỉ phụ trách SEO metadata, layout, tuyệt đối **không chứa logic nghiệp vụ**, chỉ nạp các Client Components.
   - **Feature Components (Client Component):** Đặt `'use client'` ở đầu file, xử lý form, tương tác, state, Redux hooks.
3. **Luồng dữ liệu 1 chiều & API Gateway tập trung:** Toàn bộ HTTP request đều đi qua `axiosClient` trỏ trực tiếp và duy nhất vào **API Gateway cổng `:8080/api/v1`**, tự động xử lý và chuẩn hóa lỗi `ApiError`.

---

## 2. Cấu Trúc Dự Án Chi Tiết & Nhiệm Vụ Từng Thư Mục

Cấu trúc dự án được thiết kế phẳng, trực quan và loại bỏ hoàn toàn các tiền tố rườm rà (không dùng `[locale]` trên đường dẫn URL) giúp người mới dễ tiếp cận và phát triển tính năng nhanh chóng.

### Sơ Đồ Cây Tổng Thể:

```text
gift-match-web/
├── docs/                        # 📚 Tài liệu kỹ thuật, hướng dẫn code và quy chuẩn team
├── public/                      # 🖼️ Tài nguyên tĩnh (ảnh preview, favicon, robots, icon gốc)
│   └── assets/                  # Mascot GiGi, SVG biểu cảm và hình ảnh thương hiệu
├── tests/                       # 🧪 Kiểm thử tự động hệ thống
│   ├── e2e/                     # End-to-End tests với Playwright
│   └── integration/             # Integration tests kiểm tra liên kết module
├── src/                         # 💻 TOÀN BỘ MÃ NGUỒN CHÍNH CỦA ỨNG DỤNG
│   ├── app/                     # 🌐 Hệ thống định tuyến phẳng (App Router) & Layouts
│   │   ├── (admin)/             # Phân hệ Quản trị viên (/admin)
│   │   ├── (auth)/              # Phân hệ Xác thực & Dashboard người dùng (/sign-in, /dashboard)
│   │   ├── (client)/            # Phân hệ Giao diện khách hàng (/recipients, /calendar,...)
│   │   ├── api/                 # Next.js Route Handlers nội bộ (nếu có)
│   │   ├── layout.tsx           # Root Layout cấp cao nhất của toàn bộ trang web
│   │   ├── global-error.tsx     # Bắt lỗi sập toàn cục (Global fallback error)
│   │   ├── robots.ts            # Khai báo cấu hình SEO robots.txt
│   │   └── sitemap.ts           # Khai báo cấu hình SEO sitemap.xml
│   │
│   ├── features/                # ⭐ TRUNG TÂM NGHIỆP VỤ (Feature-Based Architecture)
│   │   ├── auth/                # Nghiệp vụ Đăng nhập, Đăng ký, OTP, thẻ Auth Card
│   │   ├── counter/             # Module mẫu Redux Toolkit & Async Thunk API
│   │   ├── landing/             # Toàn bộ Sections trang chủ (Hero, 3-Tier Match,...)
│   │   └── recipient/           # Nghiệp vụ Hồ sơ Người Nhận Quà (Form, List, CRM)
│   │
│   ├── components/              # 🧩 UI Components tái sử dụng toàn dự án
│   │   ├── admin/               # Khung giao diện quản trị dùng chung (AdminLayout, Sidebar, Header)
│   │   ├── icons/               # Bộ Icon SVG thuần React (Sparkle, Gift, Coin,...)
│   │   ├── ui/                  # Các phần tử giao diện nền tảng (Button, Badge, Card,...)
│   │   └── user/                # Khung giao diện dùng chung cho trang cá nhân (UserLayout)
│   │
│   ├── libs/                    # ⚙️ Cấu hình hạ tầng & Thư viện dùng chung
│   │   ├── AxiosClient.ts       # API Client duy nhất gọi qua API Gateway :8080/api/v1
│   │   ├── Env.ts               # Validate biến môi trường bằng Zod & @t3-oss/env-nextjs
│   │   ├── Logger.ts            # Hệ thống ghi log có cấu trúc (@logtape/logtape)
│   │   ├── I18n.ts              # Nạp từ điển đa ngôn ngữ (mặc định vi.json)
│   │   ├── I18nRouting.ts       # Cấu hình danh sách ngôn ngữ hỗ trợ
│   │   └── I18nNavigation.ts    # Tiện ích điều hướng quốc tế hóa
│   │
│   ├── stores/                  # 🏪 Quản lý State toàn cục bằng Redux Toolkit
│   │   ├── store.ts             # Khởi tạo Root Store và kết hợp rootReducers
│   │   ├── hooks.ts             # Typed Hooks chuẩn (useAppDispatch, useAppSelector)
│   │   └── StoreProvider.tsx    # Provider bọc State cho ứng dụng
│   │
│   ├── validations/             # 🛡️ Zod Validation Schemas (kiểm tra hợp lệ form/dữ liệu)
│   ├── types/                   # 🏷️ Kiểu dữ liệu TypeScript dùng chung toàn hệ thống
│   ├── utils/                   # 🛠️ Hàm tiện ích thuần túy (format VND, ngày âm lịch,...)
│   ├── locales/                 # 📖 Từ điển câu chữ đa ngôn ngữ (vi.json, en.json, fr.json)
│   ├── styles/                  # 🎨 CSS toàn cục (Tailwind CSS v4 trong global.css)
│   └── proxy.ts                 # 🚪 Middleware kiểm soát đăng nhập & bảo vệ route (Clerk)
│
├── .env                         # Biến môi trường chạy máy local
├── .env.production              # Biến môi trường chạy production
├── next.config.ts               # Cấu hình Next.js (Standalone, Sentry, React Compiler)
├── vitest.config.ts             # Cấu hình Unit Test Runner
└── package.json                 # Khai báo scripts và dependencies
```

---

### Bảng Giải Thích Chi Tiết Nhiệm Vụ Từng Thư Mục

| Thư mục | Nhiệm vụ chính & Trách nhiệm | Bạn nên viết gì ở đây? |
| :--- | :--- | :--- |
| **`src/app/`** | **Định tuyến (Routing), SEO & Layout.** Mỗi thư mục con đại diện cho 1 đường dẫn URL. Áp dụng Route Groups dạng `(group)` để gom nhóm trang mà không làm dài URL. | Viết `page.tsx` (chỉ khai báo metadata và render component feature), `layout.tsx` phân vùng. |
| **`src/app/(client)/`** | Các trang giao diện công khai dành cho người dùng cuối: Trang chủ (`/`), Quản lý người nhận (`/recipients`), Lịch sự kiện (`/calendar`), Ví xu (`/wallet`), Danh sách ước (`/wishlist`). | Nạp `UserLayout` và các màn hình chính của ứng dụng. |
| **`src/app/(auth)/`** | Các trang yêu cầu xác thực Clerk: Đăng nhập (`/sign-in`), Đăng ký (`/sign-up`), Dashboard bảo vệ (`/dashboard`). | Giao diện đăng nhập, đăng ký và dashboard tài khoản. |
| **`src/app/(admin)/`** | Các trang dành riêng cho Quản trị viên (`/admin`). | Bảng điều khiển admin, danh sách đối soát sản phẩm, người dùng. |
| **`src/features/`** | **Trái tim nghiệp vụ của dự án.** Mỗi tính năng độc lập được đóng gói hoàn chỉnh thành 1 folder riêng gồm: types, API calls, Redux Slice, UI components. | Tạo thư mục mới theo tên chức năng (ví dụ `src/features/wishlist/`) khi phát triển màn hình mới. |
| **`src/components/ui/`** | Thư viện UI Atoms cơ bản dùng chung khắp ứng dụng. Không chứa logic nghiệp vụ đặc thù của riêng màn hình nào. | Button, Badge, CoinBadge, Card, Modal, Input, EmptyState,... |
| **`src/components/admin/`** | Khung giao diện Quản trị viên dùng chung (AdminLayout, AdminSidebar, AdminHeader) với mobile drawer, search, profile. | Dùng chung cho toàn bộ phân hệ trang `/admin` thông qua layout hoặc component. |
| **`src/components/icons/`** | Bộ icon SVG chuẩn của dự án được viết dưới dạng React component thuần. | SparkleIcon, GiftIcon, CoinIcon, CalendarIcon, HeartIcon,... |
| **`src/libs/`** | Nơi cấu hình và khởi tạo các Client/Thư viện nền tảng cốt lõi của ứng dụng. | `AxiosClient.ts` (API Gateway :8080), `Env.ts` (kiểm tra biến môi trường), `Logger.ts`. |
| **`src/stores/`** | Trung tâm quản lý trạng thái (State) toàn cục sử dụng **Redux Toolkit**. | Đăng ký reducer mới vào `store.ts`, lấy `useAppDispatch` và `useAppSelector` từ `hooks.ts`. |
| **`src/validations/`** | Chứa các Schema kiểm tra tính hợp lệ của dữ liệu đầu vào bằng thư viện **Zod v4**. | Định nghĩa rules xác thực form (độ dài tên, định dạng số điện thoại, ngân sách hợp lệ). |
| **`src/locales/`** | Quản lý câu chữ hiển thị giao diện theo từng ngôn ngữ: [vi.json](file:///d:/workspace/web/gift_match/gift-match-web/src/locales/vi.json) (tiếng Việt), [en.json](file:///d:/workspace/web/gift_match/gift-match-web/src/locales/en.json) (tiếng Anh). | Khai báo key-value cho các đoạn văn bản hiển thị trên màn hình. |
| **`src/utils/`** | Tập hợp các Pure Functions (hàm thuần túy) không phụ thuộc vào React Component. | Format tiền tệ `formatCurrencyVnd`, tính ngày âm lịch, cắt chuỗi an toàn. |

---

## 3. Quy Tắc Code Bắt Buộc (Core Rules)

* **Export:** Luôn dùng **Named Export** (`export const X`). Chỉ dùng `export default` cho Next.js Page & Layout.
* **Import:** Luôn dùng alias tuyệt đối `@/...` khi import giữa các thư mục khác nhau.
* **Props Component:** Nhận 1 param `props`, định nghĩa inline type, truy cập bằng `props.foo` (không destructure `{ foo }`).
* **Không dùng `useMemo` / `useCallback`:** React Compiler của React 19 tự động tối ưu.
* **TypeScript:** Tuyệt đối không dùng `any`. Không ép kiểu bừa bãi (`as Type`), ưu tiên type narrowing.
* **Đa ngôn ngữ (i18n):** Không hardcode text hiển thị. Định nghĩa trong `src/locales/vi.json`.
* **API Gateway :8080/api/v1:** Tất cả các cuộc gọi API nghiệp vụ đều thông qua `axiosClient` trong [src/libs/AxiosClient.ts](file:///d:/workspace/web/gift_match/gift-match-web/src/libs/AxiosClient.ts).
* **Comment:** Comment tiếng Việt đầu file (mục đích file) và inline các đoạn logic quan trọng.

---

## 4. Khuôn Mẫu Code 1 Module Tính Năng (Feature Blueprint)

> **Mô hình mẫu:** Tham khảo trực tiếp feature mẫu đã dựng sẵn tại `src/features/recipient/`.

Mỗi module mới tạo thư mục tại `src/features/<tên-module>/` theo đúng 6 bước sau:

### Bước 1: Khai báo Types (`types/index.ts`)
Định nghĩa Entity, Redux State và API Payloads của module.

```typescript
// src/features/wishlist/types/index.ts
export type WishlistItem = {
  id: string;
  name: string;
  price: number;
  createdAt: string;
};

export type WishlistState = {
  items: WishlistItem[];
  status: 'idle' | 'loading' | 'failed';
  errorMessage: string | null;
};

export type CreateWishlistPayload = {
  name: string;
  price: number;
};
```

---

### Bước 2: Viết API Service (`services/<name>Api.ts`)
Giao tiếp HTTP tập trung qua `axiosClient` (tự động gọi qua API Gateway `:8080/api/v1`).

```typescript
// src/features/wishlist/services/wishlistApi.ts
import { axiosClient } from '@/libs/AxiosClient';
import type { CreateWishlistPayload, WishlistItem } from '../types';

export const wishlistApi = {
  async getAll(): Promise<{ data: WishlistItem[] }> {
    const response = await axiosClient.get<{ data: WishlistItem[] }>('/wishlists');
    return response.data;
  },

  async create(payload: CreateWishlistPayload): Promise<{ data: WishlistItem }> {
    const response = await axiosClient.post<{ data: WishlistItem }>('/wishlists', payload);
    return response.data;
  },
};
```

---

### Bước 3: Tạo Redux Slice (`slices/<name>Slice.ts`) & Đăng ký Store
Quản lý trạng thái và các tác vụ bất đồng bộ bằng `createAsyncThunk`.

```typescript
// src/features/wishlist/slices/wishlistSlice.ts
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { wishlistApi } from '../services/wishlistApi';
import type { CreateWishlistPayload, WishlistItem, WishlistState } from '../types';

const initialState: WishlistState = {
  items: [],
  status: 'idle',
  errorMessage: null,
};

export const fetchWishlists = createAsyncThunk<WishlistItem[], undefined, { rejectValue: string }>(
  'wishlist/fetchWishlists',
  async (_arg, { rejectWithValue }) => {
    try {
      const res = await wishlistApi.getAll();
      return res.data;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Lỗi tải dữ liệu');
    }
  },
);

export const createWishlist = createAsyncThunk<WishlistItem, CreateWishlistPayload, { rejectValue: string }>(
  'wishlist/createWishlist',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await wishlistApi.create(payload);
      return res.data;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Lỗi tạo dữ liệu');
    }
  },
);

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchWishlists.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      .addCase(fetchWishlists.fulfilled, (state, action) => {
        state.status = 'idle';
        state.items = action.payload;
      })
      .addCase(fetchWishlists.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? 'Lỗi không xác định';
      })
      .addCase(createWishlist.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      });
  },
});

export const wishlistReducer = wishlistSlice.reducer;
```

👉 **Đăng ký vào Store toàn cục (`src/stores/store.ts`):**
```typescript
import { wishlistReducer } from '@/features/wishlist/slices/wishlistSlice';

const rootReducer = combineReducers({
  counter: counterReducer,
  recipient: recipientReducer,
  wishlist: wishlistReducer, // Đăng ký slice mới
});
```

---

### Bước 4: Viết Validation Schema (`src/validations/<Name>Validation.ts`)
Xác thực dữ liệu form bằng Zod v4.

```typescript
// src/validations/WishlistValidation.ts
import * as z from 'zod';

export const WishlistValidation = z.object({
  name: z.string().min(2, { message: 'Tên phải từ 2 ký tự' }).max(50),
  price: z.number().positive({ message: 'Giá phải lớn hơn 0' }),
});

export type WishlistFormValues = z.infer<typeof WishlistValidation>;
```

---

### Bước 5: Xây dựng UI Components (`components/`)
Các component xử lý giao diện thuộc module (gồm Card, Form, List). Luôn có `'use client'`.

```tsx
// src/features/wishlist/components/WishlistList.tsx
'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { fetchWishlists } from '../slices/wishlistSlice';

export const WishlistList = () => {
  const t = useTranslations('Wishlist');
  const dispatch = useAppDispatch();
  const items = useAppSelector((state) => state.wishlist.items);
  const status = useAppSelector((state) => state.wishlist.status);

  useEffect(() => {
    void dispatch(fetchWishlists());
  }, [dispatch]);

  if (status === 'loading' && items.length === 0) {
    return <p className="text-gray-500">{t('loading')}</p>;
  }

  if (items.length === 0) {
    return <p className="text-gray-400">{t('empty')}</p>;
  }

  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item.id} className="rounded-lg border p-3">
          <p className="font-medium text-gray-900">{item.name}</p>
          <p className="text-sm text-gray-500">{item.price}đ</p>
        </li>
      ))}
    </ul>
  );
};
```

---

### Bước 6: Khai Báo Page & Đa Ngôn Ngữ (i18n)

1. **Page chuẩn phẳng (ví dụ: `src/app/(client)/wishlist/page.tsx`):**
```tsx
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { WishlistList } from '@/features/wishlist/components/WishlistList';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('WishlistPage');
  return { title: t('meta_title'), description: t('meta_description') };
}

export default function WishlistPage() {
  return (
    <div className="py-6">
      <WishlistList />
    </div>
  );
}
```

2. **Cập nhật từ điển (`src/locales/vi.json`):**
```json
"WishlistPage": {
  "meta_title": "Danh sách mong muốn",
  "meta_description": "Quản lý danh sách mong muốn"
},
"Wishlist": {
  "loading": "Đang tải dữ liệu...",
  "empty": "Chưa có mục nào trong danh sách"
}
```

---

## 5. File Mẫu Tham Khảo Thực Tế Trong Dự Án

| Thành phần | Đường dẫn file mẫu |
| :--- | :--- |
| **Types Module** | [`src/features/recipient/types/index.ts`](../src/features/recipient/types/index.ts) |
| **API Service (API Gateway)** | [`src/features/recipient/services/recipientApi.ts`](../src/features/recipient/services/recipientApi.ts) |
| **Redux Slice** | [`src/features/recipient/slices/recipientSlice.ts`](../src/features/recipient/slices/recipientSlice.ts) |
| **Unit Test Slice** | [`src/features/recipient/slices/recipientSlice.test.ts`](../src/features/recipient/slices/recipientSlice.test.ts) |
| **Validation Schema** | [`src/validations/RecipientValidation.ts`](../src/validations/RecipientValidation.ts) |
| **Unit Test Validation** | [`src/validations/RecipientValidation.test.ts`](../src/validations/RecipientValidation.test.ts) |
| **Form Component** | [`src/features/recipient/components/RecipientForm.tsx`](../src/features/recipient/components/RecipientForm.tsx) |
| **List Component** | [`src/features/recipient/components/RecipientList.tsx`](../src/features/recipient/components/RecipientList.tsx) |
| **Client Page** | [`src/app/(client)/recipients/page.tsx`](../src/app/(client)/recipients/page.tsx) |
| **Dashboard Page** | [`src/app/(auth)/dashboard/recipients/page.tsx`](../src/app/(auth)/dashboard/recipients/page.tsx) |

---

## 6. Quy Định Git Commit (Conventional Commits)

Dự án cài đặt Git Hook (`lefthook` + `commitlint`) tự động kiểm tra commit message. **Nếu sai định dạng, commit sẽ bị từ chối.**

### Cú pháp bắt buộc:
```bash
git commit -m "type: mô tả ngắn gọn bằng tiếng Anh hoặc tiếng Việt"
```
*(Lưu ý: Sau dấu hai chấm `:` phải có khoảng trắng, không có dấu chấm ở cuối câu).*

### Bảng các `type` được phép sử dụng:

| Type | Khi nào sử dụng? | Ví dụ thực tế |
| :--- | :--- | :--- |
| **`feat`** | Thêm tính năng, component, màn hình mới | `git commit -m "feat: add recipient form component"` |
| **`fix`** | Sửa lỗi, fix bug | `git commit -m "fix: resolve lunar date conversion error"` |
| **`chore`** | Cấu hình, cài package, setup framework/công cụ | `git commit -m "chore: setup feature-based architecture"` |
| **`docs`** | Viết hoặc cập nhật file tài liệu (`*.md`) | `git commit -m "docs: add git commit guide to huong-dan-code"` |
| **`style`** | Chỉnh sửa giao diện UI, Tailwind CSS, căn chỉnh | `git commit -m "style: adjust recipient card padding"` |
| **`refactor`** | Tái cấu trúc code (không đổi tính năng, không fix bug) | `git commit -m "refactor: simplify redux slice thunk actions"` |
| **`test`** | Viết thêm hoặc sửa Unit Test | `git commit -m "test: add tests for recipient validation"` |
| **`perf`** | Cải thiện hiệu năng render hoặc nạp dữ liệu | `git commit -m "perf: optimize gift recommendation query"` |

> ⚠️ **Lỗi phổ biến cần tránh:** Không dùng các từ tự chế như `setup:`, `add:`, `update:`, `clean:` vì `commitlint` sẽ báo lỗi và chặn commit.

---

## 7. Checklist Bắt Buộc Trước Khi Tạo Pull Request (PR)

Chạy bộ lệnh kiểm thử sau trong terminal và đảm bảo **không có bất kỳ lỗi nào**:

```bash
npm run check:types  # 1. Kiểm tra toàn bộ kiểu dữ liệu TypeScript (0 lỗi)
npm run lint         # 2. Kiểm tra linter và định dạng code
npm run check:deps   # 3. Kiểm tra code/dependencies thừa (Knip)
npm run check:i18n   # 4. Kiểm tra thiếu/thừa key đa ngôn ngữ
npm run test         # 5. Chạy toàn bộ Unit Tests (Vitest)
```
