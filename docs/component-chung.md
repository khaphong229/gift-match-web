# 🧩 Hướng Dẫn Dùng Component Chung

> **Dành cho:** Toàn bộ thành viên Frontend Team
> **Mục đích:** Biết dự án đã có sẵn component nào, dùng ở đâu, dùng thế nào, để không ai phải tự dựng lại bảng, modal, ô chọn, thông báo…
> **Đọc kèm:** [huong-dan-code.md](./huong-dan-code.md) (kiến trúc và quy tắc code chung)

---

## 1. Nguyên Tắc Bắt Buộc

1. **Có sẵn thì dùng, không tự viết lại.** Trước khi dựng một nút, bảng, modal hay ô chọn mới, tra mục 3–5 của tài liệu này.
2. **Thiếu tính năng thì bổ sung vào component chung**, không copy ra một bản riêng trong feature. Sửa component chung thì báo nhóm và chạy lại test.
3. **Không tự dựng các thứ sau trong feature:**

   | ❌ Không tự dựng | ✅ Dùng thay thế |
   |---|---|
   | `<div className="fixed inset-0 ...">` làm popup | `Modal` |
   | `<select>` gốc của trình duyệt | `Select` |
   | `<input type="date">` gốc | `DatePicker` |
   | `<table>` trong màn Admin | `AdminTable` |
   | Nút "Trang trước / Trang sau" tự viết | `AdminPagination` |
   | State `isOpen` riêng chỉ để hiện thông báo | `toast.success(...)` |
   | Spinner chờ toàn trang | `BrandLoadingScreen` |
   | Ghi đè màu nút `className="bg-[#...]!"` | Chọn đúng `variant` của `Button` |

4. **Màu lấy từ token** (`bg-gm-primary`, `text-gm-ink`…), hạn chế viết mã màu cứng. Xem mục 6.

---

## 2. Component Nằm Ở Đâu?

```
src/components/
├── ui/          ← Component dùng cho MỌI màn (người dùng + admin)
│   ├── Button, IconButton, BackButton
│   ├── Badge, CoinBadge, InitialsAvatar
│   ├── Modal, Select, DatePicker, SearchInput
│   ├── Toast (toast, ToastViewport), InlineAlert, EmptyState
│   ├── BrandLoadingScreen, ProductCard
│   └── index.ts          → import từ '@/components/ui'
├── admin/       ← Component CHỈ dùng trong phần Admin (/admin/*)
│   ├── AdminLayout, AdminHeader, AdminSidebar, AdminGuard
│   ├── AdminPageHeader, AdminToolbar, AdminSearchInput, AdminStatCard
│   ├── AdminDataCard, AdminTable, AdminPagination
│   ├── AdminConfirmDialog, AdminDetailList, AdminAccessDenied
│   ├── form/   (AdminFormSection, AdminFormField, AdminOptionCards, ADMIN_INPUT_CLASS)
│   └── index.ts          → import từ '@/components/admin'
└── icons/       ← Icon và mascot GiGi → import từ '@/components/icons'
```

Luôn import qua file `index.ts`:

```tsx
import { Button, Modal, Select, toast } from '@/components/ui';
import { AdminTable, AdminPagination } from '@/components/admin';
import { AppIcon, PlusIcon } from '@/components/icons';
```

---

## 3. Component Chung (`@/components/ui`)

### 3.1. `Button`: nút bấm

| Prop | Giá trị | Ghi chú |
|---|---|---|
| `variant` | `primary` · `secondary` · `accent` · `outline` · `ghost` · `danger` | Mặc định `secondary` |
| `size` | `sm` · `md` · `lg` | Mặc định `md` |
| `isLoading`, `loadingText` | | Hiện spinner và khoá nút |
| `leftIcon`, `rightIcon` | ReactNode | |
| `fullWidth`, `disabled`, `type`, `onClick` | | |

```tsx
<Button variant="primary" size="sm" leftIcon={<PlusIcon size={16} />} onClick={openCreate}>
  Tạo mới
</Button>
<Button variant="danger" isLoading={isDeleting} loadingText="Đang xoá...">Xoá</Button>
```

- `primary`: hành động chính, mỗi khu vực chỉ nên có 1 nút này.
- `danger`: xoá hoặc thao tác không hoàn tác được.

### 3.2. `IconButton`: nút chỉ có icon

```tsx
<IconButton icon="trash" label="Xoá" variant="danger" size="sm" onClick={onDelete} />
```

`label` bắt buộc: dùng làm tooltip và cho trình đọc màn hình. `variant`: `neutral` · `primary` · `success` · `warning` · `danger`.

### 3.3. `BackButton`: nút quay lại

```tsx
<BackButton label="Quay lại" fallbackHref="/vi-xu" />
```

Quay lại trang trước. Nếu không có lịch sử thì chuyển tới `fallbackHref`.

### 3.4. `Badge`: nhãn trạng thái

```tsx
<Badge variant="success">Hoạt động</Badge>
<Badge variant="error">Ngưng hoạt động</Badge>
<Badge variant="primary" icon={<StarIcon size={12} />}>PRO</Badge>
```

| `variant` | Dùng cho |
|---|---|
| `primary` | Nhấn mạnh (vai trò Admin, gói đặc biệt) |
| `neutral` | Mặc định, thông tin phụ |
| `success` · `warning` · `error` | Trạng thái thành công / cảnh báo / lỗi |
| `score` · `discount` · `time` · `tag` | Thẻ sản phẩm phía người dùng |

### 3.5. `CoinBadge`, `InitialsAvatar`

```tsx
<CoinBadge amount={1200} size="md" showPlus href="/vi-xu" />
<InitialsAvatar initials="TD" size="md" />
```

### 3.6. `Modal`: mọi popup

| Prop | Ghi chú |
|---|---|
| `isOpen`, `onClose` | Bắt buộc. Esc và bấm ra ngoài sẽ gọi `onClose` |
| `title`, `subtitle` | Tiêu đề và mô tả ở header |
| `footer` | Thường là cụm nút Huỷ / Lưu |
| `size` | `sm` · `md` · `lg` · `xl` · `fullscreen` |
| `closeOnBackdrop` | Đặt `false` khi đang gửi dữ liệu |
| `onBack`, `backLabel` | Modal nhiều bước |
| `surface` | `light` (mặc định) · `navy` |

```tsx
<Modal
  isOpen={isOpen}
  onClose={close}
  size="md"
  title="Thêm người nhận"
  subtitle="Nhập thông tin để GiGi gợi ý quà phù hợp."
  footer={
    <div className="flex justify-end gap-2.5">
      <Button variant="secondary" size="sm" onClick={close}>Huỷ</Button>
      <Button variant="primary" size="sm" isLoading={isSaving} onClick={save}>Lưu</Button>
    </div>
  }
>
  {/* nội dung form */}
</Modal>
```

Modal đã có sẵn hiệu ứng mở, khoá cuộn trang nền và đóng bằng Esc. **Không tự dựng popup bằng `fixed inset-0`.**

### 3.7. `Select`: ô chọn

Thay cho `<select>` gốc: danh sách xổ xuống có hiệu ứng và dấu ✓, dùng được bằng bàn phím (mũi tên, Esc).

| Prop | Ghi chú |
|---|---|
| `value`, `options`, `onChange` | `options: { value: string; label: string }[]` |
| `label` | Nhãn hiện trong ô, ví dụ "Vai trò:" |
| `ariaLabel` | Tên cho trình đọc màn hình khi không có `label` |
| `fullWidth` | Dùng trong form (rộng hết ô) |
| `size` | `sm` · `md` |
| `placement` | `top` khi ô nằm sát cuối trang (ví dụ ô chọn số dòng mỗi trang) |
| `isInvalid`, `id` | Dùng trong form có kiểm tra lỗi |

```tsx
const STATUS_OPTIONS = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'ACTIVE', label: 'Đang chạy' },
];

<Select label="Trạng thái" value={status} options={STATUS_OPTIONS} onChange={setStatus} />
```

`value` luôn là `string`. Giá trị số thì chuyển: `value={String(limit)}`, `onChange={(v) => setLimit(Number(v))}`.

### 3.8. `DatePicker`: ô chọn ngày

Thay cho `<input type="date">` gốc: lịch theo tháng, chọn nhanh tháng và năm, nút "Hôm nay" và "Xoá".

| Prop | Ghi chú |
|---|---|
| `value`, `onChange` | Ngày dạng `YYYY-MM-DD`, chuỗi rỗng khi chưa chọn |
| `disableFuture` | Không cho chọn ngày sau hôm nay (ngày sinh) |
| `minYear`, `maxYear` | Khoảng năm trong ô chọn năm (mặc định 1920 → năm nay + 10) |
| `id`, `isInvalid`, `placeholder` | Dùng trong form có kiểm tra lỗi |

```tsx
<AdminFormField id="birthdate" label="Ngày sinh" error={errors.birthDate}>
  <DatePicker id="birthdate" value={birthDate} disableFuture onChange={setBirthDate} />
</AdminFormField>
```

### 3.9. `toast`: thông báo nổi

Gọi trực tiếp ở bất cứ đâu, không cần state:

```tsx
import { toast } from '@/components/ui';

toast.success('Đã lưu', { message: 'Cập nhật thông tin thành công.' });
toast.error('Lưu không thành công', { message: error.message });
toast.warning('Sắp hết hạn', { message: 'Gói PRO hết hạn sau 3 ngày.' });
toast.info('Đang đồng bộ dữ liệu');
toast.reward('Nhận 50 xu', { actionLabel: 'Xem ví', onActionClick: () => router.push('/vi-xu') });

const id = toast.info('Đang xử lý...', { autoHideMs: null }); // không tự tắt
toast.dismiss(id);
```

- Loại toast: `success` · `error` · `warning` · `info` · `reminder` · `reward`.
- Tự tắt sau 4,5 giây (lỗi: 6,5 giây). Rê chuột vào thì tạm dừng. Mỗi lúc hiện tối đa 3 toast.
- `ToastViewport` đã gắn sẵn ở layout gốc, **không cần gắn thêm**. Riêng test có dùng `toast` thì phải render `<ToastViewport />`.
- Thông báo sau khi chuyển trang: lưu vào `sessionStorage` key `giftmatch_toast`, `GlobalToastListener` sẽ tự hiện.
- Code cũ dùng `<Toast isOpen ... onClose />` vẫn chạy, nhưng code mới nên dùng `toast(...)`.

### 3.10. `InlineAlert`: thông báo ngay trong trang

Dùng khi lỗi cần nằm cố định trong trang, ví dụ lỗi tải danh sách hoặc lỗi chung của form:

```tsx
<InlineAlert
  variant="error"
  title="Không thể tải dữ liệu"
  message={error}
  actionLabel="Thử lại"
  onActionClick={reload}
/>
```

### 3.11. `EmptyState`: trạng thái trống

```tsx
<EmptyState
  title="Chưa có người nhận"
  description="Thêm người nhận đầu tiên để GiGi gợi ý quà."
  actionLabel="Thêm người nhận"
  onActionClick={openCreate}
  mascotVariant="empty"
/>
```

### 3.12. `SearchInput`: ô tìm kiếm (trang người dùng)

```tsx
<SearchInput value={query} placeholder="Tìm quà..." onChange={(e) => setQuery(e.target.value)} />
```

Trong Admin thì dùng `AdminSearchInput` (mục 4.2).

### 3.13. `BrandLoadingScreen`: màn chờ toàn trang

```tsx
<BrandLoadingScreen tone="client" message="Đang tải dữ liệu" />
```

Có logo GiftMatch, vòng tròn tự điền và chấm nhảy. `tone`: `client` (trang người dùng) hoặc `admin`.

### 3.14. `ProductCard`: thẻ sản phẩm gợi ý

Thẻ quà ở trang người dùng: ảnh, giá, điểm phù hợp, giảm giá, yêu thích. Xem đủ props trong `src/components/ui/ProductCard.tsx`.

---

## 4. Component Admin (`@/components/admin`)

### 4.1. Bố cục chuẩn của một màn Admin

```
AdminPageHeader      tiêu đề · mô tả · nút "Tạo mới"
AdminStatGrid        (tuỳ chọn) thẻ KPI
AdminToolbar         ô tìm kiếm + Select lọc   |   Select sắp xếp
AdminDataCard
  ├─ AdminTable      bảng dữ liệu
  └─ AdminPagination (footer) phân trang
Modal / AdminConfirmDialog
```

**Màn mẫu để tham khảo:** màn Người dùng trong `src/features/admin-users/components/`. Mở `AdminUsersView.tsx` và `AdminUsersTable.tsx` để xem cách ghép đầy đủ.

### 4.2. Đầu trang và bộ lọc

```tsx
import { AdminPageHeader, AdminSearchInput, AdminToolbar } from '@/components/admin';
import { Button, Select } from '@/components/ui';

<AdminPageHeader
  title="Voucher"
  description="Quản lý mã ưu đãi"
  actions={<Button variant="primary" size="sm" onClick={openCreate}>Tạo voucher</Button>}
/>

<AdminToolbar
  trailing={<Select label="Sắp xếp" value={sort} options={SORT_OPTIONS} onChange={setSort} />}
>
  <AdminSearchInput value={query} onChange={setQuery} placeholder="Tìm theo mã, tên..." />
  <Select label="Trạng thái" value={status} options={STATUS_OPTIONS} onChange={setStatus} />
</AdminToolbar>
```

- `AdminToolbar`: ô lọc đặt trong `children` (bên trái), ô sắp xếp đặt ở `trailing` (bên phải). Màn hình hẹp tự xuống dòng.
- `AdminSearchInput` có sẵn nút ✕ để xoá từ khoá.

### 4.3. Thẻ KPI

```tsx
<AdminStatGrid>
  <AdminStatCard label="Tổng voucher" value="128" />
  <AdminStatCard label="Đang chạy" value="96" tone="success" />
  <AdminStatCard label="Sắp hết" value="7" tone="warning" hint="Còn dưới 10 mã" />
  <AdminStatCard label="Đã đổi hôm nay" value="42" tone="primary" isLoading={isLoading} />
</AdminStatGrid>
```

`tone`: `neutral` · `primary` · `success` · `warning` · `info`.

### 4.4. Bảng và phân trang

```tsx
import type { AdminTableColumn } from '@/components/admin';
import { AdminDataCard, AdminPagination, AdminTable } from '@/components/admin';
import { Badge } from '@/components/ui';

const columns: AdminTableColumn<Voucher>[] = [
  { key: 'code', header: 'Mã', render: (v) => <span className="font-semibold">{v.code}</span> },
  { key: 'title', header: 'Tên', className: 'min-w-[220px]', render: (v) => v.title },
  {
    key: 'status',
    header: 'Trạng thái',
    render: (v) => (
      <Badge variant={v.isActive ? 'success' : 'neutral'}>{v.isActive ? 'Đang chạy' : 'Tạm dừng'}</Badge>
    ),
  },
  { key: 'actions', header: 'Thao tác', align: 'right', render: (v) => <VoucherRowActions voucher={v} /> },
];

<AdminDataCard
  footer={
    <AdminPagination
      page={page}
      hasNext={meta.hasNext}
      total={meta.total}
      totalPages={meta.totalPages}
      pageSize={limit}
      isLoading={isLoading}
      onPageChange={setPage}
      onPageSizeChange={(size) => {
        setLimit(size);
        setPage(1);
      }}
    />
  }
>
  <AdminTable
    columns={columns}
    rows={vouchers}
    getRowKey={(v) => v.id}
    isLoading={isLoading}
    emptyTitle="Chưa có voucher"
    emptyDescription="Không có voucher nào khớp bộ lọc."
    emptyActionLabel={hasFilter ? 'Đặt lại bộ lọc' : undefined}
    onEmptyAction={hasFilter ? resetFilters : undefined}
  />
</AdminDataCard>
```

**`AdminTable`:**

| Prop | Ghi chú |
|---|---|
| `columns` | `{ key, header, render(row), align?, className? }[]` |
| `rows`, `getRowKey` | Dữ liệu và khoá duy nhất của mỗi dòng |
| `isLoading`, `loadingRowCount` | Hiện dòng skeleton (mặc định 5 dòng) |
| `emptyTitle`, `emptyDescription`, `emptyActionLabel`, `onEmptyAction` | Trạng thái trống |
| `onRowClick` | Bấm cả dòng để mở chi tiết (tuỳ chọn) |

**`AdminPagination`:**

| Prop | Ghi chú |
|---|---|
| `page`, `hasNext`, `onPageChange` | Bắt buộc |
| `total`, `totalPages` | API trả tổng thì truyền vào để hiện "Trang 2/5 · Tổng 48 bản ghi" |
| `itemCount` | API **không** trả tổng thì truyền số dòng đang có |
| `pageSize`, `onPageSizeChange`, `pageSizeOptions` | Cho đổi số dòng mỗi trang (mặc định 10/20/50) |
| `isLoading` | Khoá nút khi đang tải |

> 💡 Khai báo `columns` ngay trong component để hàm `render` dùng được props và state. Không cần `useMemo`, React Compiler đã tự tối ưu.

### 4.5. Form tạo / sửa trong modal

```tsx
import {
  ADMIN_INPUT_CLASS,
  AdminFormField,
  AdminFormSection,
  AdminOptionCards,
} from '@/components/admin';
import { Select } from '@/components/ui';

<div className="flex flex-col gap-4">
  <AdminFormSection title="Thông tin chung" description="Tên và mã hiển thị cho người dùng.">
    <AdminFormField id="voucher-code" label="Mã" required error={errors.code}>
      <input
        id="voucher-code"
        value={values.code}
        aria-invalid={Boolean(errors.code)}
        onChange={(e) => update('code', e.target.value)}
        className={ADMIN_INPUT_CLASS}
      />
    </AdminFormField>

    <AdminFormField id="voucher-type" label="Loại" hint="Áp dụng cho đơn hàng hoặc vận chuyển.">
      <Select id="voucher-type" fullWidth value={values.type} options={TYPE_OPTIONS} onChange={(v) => update('type', v)} />
    </AdminFormField>

    <AdminOptionCards
      name="voucher-status"
      label="Trạng thái"
      required
      value={values.status}
      options={[
        { value: 'ACTIVE', label: 'Đang chạy', description: 'Người dùng đổi được' },
        { value: 'PAUSED', label: 'Tạm dừng', description: 'Ẩn khỏi cửa hàng' },
      ]}
      onChange={(v) => update('status', v)}
    />
  </AdminFormSection>
</div>
```

- `AdminFormSection`: nhóm trường có tiêu đề, bố cục 2 cột trên desktop. Trường cần rộng hết hàng thì thêm `className="sm:col-span-2"` cho `AdminFormField`.
- `AdminFormField`: nhãn + ô nhập + dòng lỗi (`error`) hoặc gợi ý (`hint`).
- `ADMIN_INPUT_CLASS`: class chuẩn cho `input`. Thêm `aria-invalid` để viền tự chuyển đỏ khi lỗi.
- `AdminOptionCards`: chọn dạng thẻ, hợp cho 2–4 lựa chọn ngắn. Nhiều hơn thì dùng `Select`.

### 4.6. Modal xem chi tiết

```tsx
<AdminDetailList
  title="Thông tin cá nhân"
  fields={[
    { label: 'Số điện thoại', value: user.phone ?? '—' },
    { label: 'Ngày sinh', value: formatDate(user.birthDate) },
  ]}
/>
```

### 4.7. Xác nhận xoá

```tsx
<AdminConfirmDialog
  isOpen={target !== null}
  title="Xác nhận xoá voucher"
  description={<>Voucher <strong>{target?.code}</strong> sẽ bị xoá và không khôi phục được.</>}
  confirmLabel="Xoá voucher"
  isSubmitting={isDeleting}
  onCancel={() => setTarget(null)}
  onConfirm={handleDelete}
/>
```

- Mặc định `tone="danger"` (nút đỏ, icon thùng rác). Thao tác không phải xoá thì dùng `tone="default"`.
- Cần thêm ô nhập lý do, checkbox… thì đặt vào `children`.
- Khi `isSubmitting` đang bật, người dùng không đóng được hộp thoại.

### 4.8. Lỗi quyền truy cập

```tsx
<AdminAccessDenied status={403} />
<AdminAccessDenied status={401} redirectPath="/admin/vouchers" />
```

---

## 5. Icon (`@/components/icons`)

```tsx
import { AppIcon, PlusIcon, GigiMascot } from '@/components/icons';

<AppIcon name="trash" size={16} />
<PlusIcon size={16} />
<GigiMascot variant="happy" size={80} />
```

- `AppIcon`: icon nét, chọn bằng `name` (`check`, `x`, `alert`, `info`, `trash`, `edit`, `search`, `coin`, `bell`, `lock`, `chevron-down`…). Xem đủ danh sách ở `AppIconName` trong `src/components/icons/AppIcon.tsx`.
- Một số icon có tên riêng cho tiện: `PlusIcon`, `CloseIcon`, `RefreshIcon`, `SearchIcon`, `CheckIcon`, `ChevronDownIcon`, `TrashIcon`…
- `GigiMascot`: mascot GiGi, `variant` gồm `mark` · `default` · `happy` · `thinking` · `reminder` · `empty` · `coin`.
- **Không cài thêm thư viện icon** (lucide, heroicons…). Thiếu icon thì bổ sung vào `AppIcon.tsx`.

---

## 6. Màu Sắc (Design Token)

Token khai báo trong `src/styles/global.css`, dùng như class Tailwind thường: `bg-gm-primary`, `text-gm-ink-muted`, `border-gm-outline`…

| Token | Màu | Dùng cho |
|---|---|---|
| `gm-primary` | `#EF6B5B` | **Màu chính của web**: nút chính, viền focus, mục đang chọn |
| `gm-primary-soft` | `#FDE8E1` | Nền nhạt của mục đang chọn |
| `gm-primary-ink` | `#D95D4C` | Chữ trên nền nhạt, hover nút chính |
| `gm-coin`, `gm-coin-soft`, `gm-coin-ink` | vàng | Xu, phần thưởng, cảnh báo nhẹ |
| `gm-ink`, `gm-ink-secondary`, `gm-ink-muted` | | Chữ chính, chữ phụ, chữ mờ |
| `gm-canvas` | `#FCF9F2` | Nền kem của trang |
| `gm-outline` | `#ECE6DA` | Viền thẻ, đường kẻ bảng |
| `gm-success`, `gm-warning`, `gm-error` | | **Chỉ** cho trạng thái thành công / cảnh báo / lỗi |

> ⚠️ Màu xanh `#0E7C6B` **không còn là màu nhấn** của Admin. Màn cũ nào còn dùng thì đổi sang `gm-primary` khi sửa.

---

## 7. Hiệu Ứng Có Sẵn

Khai báo trong `src/styles/global.css`, dùng như class Tailwind:

| Class | Dùng cho |
|---|---|
| `animate-gm-fade-in` | Hiện dần (nền mờ của modal, màn chờ) |
| `animate-gm-modal-in` | Hộp thoại trượt nhẹ lên khi mở |
| `animate-gm-dropdown-in` | Danh sách xổ xuống |
| `animate-gm-toast-in` / `animate-gm-toast-out` | Toast vào / ra |
| `animate-gm-mascot-ready` | Mascot, logo nảy nhẹ |

Luôn thêm `motion-reduce:animate-none` để tôn trọng người dùng bật chế độ giảm chuyển động.

---

## 8. Màn Cũ Chưa Chuyển Sang Component Chung

Ai sửa màn nào thì chuyển luôn màn đó:

| Màn | Việc cần làm |
|---|---|
| 10 màn Billing (`src/features/admin-billing`) | Đổi import từ `shared/AdminTableLayout` sang `@/components/admin`, thay `<table>` bằng `AdminTable` |
| Matching (`AdminMatchingSessionsTable.tsx`) | Thay bảng, phân trang, modal tự dựng |
| Notification Logs, Broadcast Runs (`src/features/admin/components`) | Thay 3 modal `fixed inset-0` bằng `Modal` |
| Bảng điều khiển (`src/app/(admin)/admin/page.tsx`) | Thay bảng bằng `AdminTable`, thẻ số liệu bằng `AdminStatCard` |

Khi không còn màn nào import `src/features/admin-billing/components/shared/AdminTableLayout.tsx` thì xoá file đó.

---

## 9. Checklist Trước Khi Tạo Pull Request

- [ ] Không còn `<select>`, `<input type="date">`, popup `fixed inset-0` hay `<table>` tự dựng (trong Admin).
- [ ] Thông báo dùng `toast`, xác nhận xoá dùng `AdminConfirmDialog` / `Modal`.
- [ ] Không ghi đè màu nút. Màu lấy từ token `gm-*`.
- [ ] Sửa component chung thì đã chạy lại test: `npx vitest run --project ui`.
- [ ] Đã chạy lint và type-check (hook pre-commit tự chạy khi commit).
