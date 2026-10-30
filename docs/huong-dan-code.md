# 📘 Quy Chuẩn Kiến Trúc & Hướng Dẫn Code Frontend

> **Dành cho:** Toàn bộ thành viên Frontend Team  
> **Tech Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Redux Toolkit · Axios · Zod · next-intl

---

## 1. Kiến Trúc Frontend (Architecture Overview)

Dự án áp dụng mô hình **Feature-Based Architecture (Kiến trúc hướng tính năng)** kết hợp với **Next.js App Router (Server/Client Separation)** và **Unidirectional Data Flow (Luồng dữ liệu một chiều)**:

```
┌─────────────────────────────────────────────────────────────┐
│                    Next.js App Router                       │
│  Page (Server Component) ──► Điều phối Route, SEO, i18n     │
└──────────────────────────────┬──────────────────────────────┘
                               │ render
┌──────────────────────────────▼──────────────────────────────┐
│             Feature Module (Client Components)              │
│                                                             │
│   [UI Component] ◄────────(useAppSelector)────────┐         │
│          │                                        │         │
│          ▼ dispatch                               │         │
│   [Async Thunk] ──► [API Service] ──► [Backend]   │         │
│          │                                        │         │
│          ▼ fulfilled / rejected                   │         │
│   [Slice Reducer] ──► [Redux Store State] ────────┘         │
└─────────────────────────────────────────────────────────────┘
```

### 3 Trụ Cột Chính:
1. **Vertical Slicing (Feature-Based):** Mỗi tính năng nghiệp vụ nằm trọn trong 1 thư mục riêng tại `src/features/<tên-feature>/`. Dev làm feature nào chỉ code trong feature đó, không đụng chạm chéo, tránh tối đa xung đột Git.
2. **Server & Client Separation:** 
   - **Page (Server Component):** Chỉ phụ trách SEO metadata, layout, bắt buộc gọi `setRequestLocale(locale)`, tuyệt đối **không chứa logic nghiệp vụ**, chỉ nạp các Client Components.
   - **Feature Components (Client Component):** Đặt `'use client'` ở đầu file, xử lý form, tương tác, state, Redux hooks.
3. **Luồng dữ liệu 1 chiều:** UI dispatch Redux action/thunk → Service gọi API bằng `axiosClient` → Reducer cập nhật Store → UI tự động re-render.

---

## 2. Cấu Trúc Thư Mục Chuẩn (`src/`)

```
src/
├── app/                  # Routing & Pages (Server Components mỏng, SEO, Layout)
├── features/             # ⭐ TRUNG TÂM NGHIỆP VỤ — từng module chức năng
│   └── <feature-name>/   # Gồm: types/, services/, slices/, components/
├── components/           # UI Component dùng chung toàn dự án (Button, Modal, Header,...)
├── libs/                 # Cấu hình thư viện dùng chung (AxiosClient, Env, I18n)
├── stores/               # Redux Root Store & Typed Hooks (useAppDispatch, useAppSelector)
├── validations/          # Zod Validation Schemas cho form/input
├── types/                # Types dùng chung toàn hệ thống
├── utils/                # Hàm tiện ích thuần túy (format tiền tệ, ngày tháng)
└── locales/              # Bản dịch đa ngôn ngữ: vi.json, en.json, fr.json
```

---

## 3. Quy Tắc Code Bắt Buộc (Core Rules)

* **Export:** Luôn dùng **Named Export** (`export const X`). Chỉ dùng `export default` cho Next.js Page & Layout.
* **Import:** Luôn dùng alias tuyệt đối `@/...` khi import giữa các thư mục khác nhau.
* **Props Component:** Nhận 1 param `props`, định nghĩa inline type, truy cập bằng `props.foo` (không destructure `{ foo }`).
* **Không dùng `useMemo` / `useCallback`:** React Compiler của React 19 tự động tối ưu.
* **TypeScript:** Tuyệt đối không dùng `any`. Không ép kiểu (`as Type`), ưu tiên type narrowing.
* **Đa ngôn ngữ (i18n):** Tuyệt đối không hardcode text hiển thị. Phải định nghĩa trong `src/locales/` (`vi.json`, `en.json`, `fr.json`).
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
Giao tiếp HTTP tập trung qua `axiosClient`.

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

1. **Page (`src/app/[locale]/(auth)/dashboard/wishlist/page.tsx`):**
```tsx
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { WishlistList } from '@/features/wishlist/components/WishlistList';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: 'WishlistPage' });
  return { title: t('meta_title'), description: t('meta_description') };
}

export default async function WishlistPage(props: Props) {
  const { locale } = await props.params;
  setRequestLocale(locale); // Bắt buộc cho Server Component

  return (
    <div className="py-6">
      <WishlistList />
    </div>
  );
}
```

2. **Cập nhật từ điển (`src/locales/vi.json`, `en.json`, `fr.json`):**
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
| **API Service** | [`src/features/recipient/services/recipientApi.ts`](../src/features/recipient/services/recipientApi.ts) |
| **Redux Slice** | [`src/features/recipient/slices/recipientSlice.ts`](../src/features/recipient/slices/recipientSlice.ts) |
| **Unit Test Slice** | [`src/features/recipient/slices/recipientSlice.test.ts`](../src/features/recipient/slices/recipientSlice.test.ts) |
| **Validation Schema** | [`src/validations/RecipientValidation.ts`](../src/validations/RecipientValidation.ts) |
| **Unit Test Validation** | [`src/validations/RecipientValidation.test.ts`](../src/validations/RecipientValidation.test.ts) |
| **Form Component** | [`src/features/recipient/components/RecipientForm.tsx`](../src/features/recipient/components/RecipientForm.tsx) |
| **List Component** | [`src/features/recipient/components/RecipientList.tsx`](../src/features/recipient/components/RecipientList.tsx) |
| **Dashboard Page** | [`src/app/[locale]/(auth)/dashboard/recipients/page.tsx`](../src/app/%5Blocale%5D/(auth)/dashboard/recipients/page.tsx) |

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

Chạy bộ 5 lệnh kiểm thử sau trong terminal và đảm bảo **không có bất kỳ lỗi nào**:

```bash
bun run check:types  # 1. Kiểm tra toàn bộ kiểu dữ liệu TypeScript
bun run lint         # 2. Kiểm tra linter và định dạng code
bun run check:deps   # 3. Kiểm tra code/dependencies thừa (Knip)
bun run check:i18n   # 4. Kiểm tra thiếu/thừa key đa ngôn ngữ
bun run test         # 5. Chạy toàn bộ Unit Tests (Vitest)
```
