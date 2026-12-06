# 🧩 Hướng Dẫn Dùng Component Chung

> **Dành cho:** Toàn bộ thành viên Frontend Team
> **Mục đích:** Biết dự án đã có sẵn component nào, dùng ở đâu, dùng thế nào, để không ai phải tự dựng lại card, bảng, modal, ô chọn, thông báo…
> **Figma chuẩn:** [GiftMatch Design System & Screens](https://www.figma.com/design/zH7V6DbZgkctgiwtr8ggSJ)
> **Đọc kèm:** [huong-dan-design.md](./huong-dan-design.md) (bộ Design Tokens & quy tắc UI/UX), [huong-dan-code.md](./huong-dan-code.md) (kiến trúc và quy tắc code chung)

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
│   ├── Card, DateTile, OccasionCard, EventCard, QuestCard, StatCard
│   ├── Button, IconButton, BackButton
│   ├── Badge, Chip, CoinBadge, InitialsAvatar
│   ├── Modal, Select, DatePicker, SearchInput, TextField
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
└── icons/       ← Icon, hình minh hoạ quà và mascot GiGi → import từ '@/components/icons'
```

Luôn import qua file `index.ts`:

```tsx
import { Button, Modal, Select, toast } from '@/components/ui';
import { AdminTable, AdminPagination } from '@/components/admin';
import { AppIcon, PlusIcon } from '@/components/icons';
```

**Đối chiếu với Figma** ([GiftMatch Design File](https://www.figma.com/design/zH7V6DbZgkctgiwtr8ggSJ), trang **01 — Design System**): thấy component nào trong thiết kế thì dùng component code tương ứng, không dựng lại.

| Figma (`01 — Design System`) | Code (`@/components/*`) | Ghi chú |
|---|---|---|
| `Button` (`variant` × `size`) | `Button` | Đầy đủ `sm`/`md`/`lg` cho các variant `primary`, `secondary`, `accent`, `amber`, `dark`, `outline`, `ghost`, `danger` |
| `FilterPill` / `Chip` | `Chip` | `default` → mặc định, `active` → `isSelected`, các style khác → `tone` |
| `TextField` (`Default` / `Focus` / `Error`) | `TextField` | Viền focus tự đổi theo `gm-primary`, truyền `error` để báo lỗi |
| `InitialsAvatarSet` | `InitialsAvatar` | Avatar chữ viết tắt của User/Admin |
| `UserHeader` | `UserHeader` (`@/components/user`) | Dùng logo `GigiMark` (`Icon / GigiMark`) thống nhất |
| `AdminSidebar` | `AdminSidebar` (`@/components/admin`) | 5 nhóm trạng thái mở rộng, icon từ `AppIcon` |
| `ProductCard` (`catalog` / `matching`) | `ProductCard` | Truyền `embedded` khi đặt lồng trong wrapper card (như `MatchingResults`) |
| `OccasionTile` (`default` / `upcoming`) | `OccasionCard` + `DateTile` | Phong cách lịch biên tập (`Lora Bold`), không dùng icon clipart |
| `HomeUpcomingOccasionsBar` | `EventCard` + `DateTile` | 3 card tách rời nhau (`gap-5`), không dính viền |
| `HomeDailyQuests` | `QuestCard` | 2 card tách rời nhau, icon squircle `bg-gm-primary-soft` |
| `StatCard` | `StatCard` (`@/components/ui`) / `AdminStatCard` (`@/components/admin`) | Thẻ số liệu kèm pill tăng/giảm |
| `Icon / GigiMark` | `GigiMark` | Logo hộp quà chính thức của UserHeader, Auth & AdminSidebar |
| `Icon / App / <name>` | `AppIcon name="…"` | Đủ 63 icon nét đồng bộ |
| `Illustration / Gift / <name>` | `GiftIllustration name="…"` | 8 hình minh hoạ quà tặng |
| `Mascot / GiGi *` | `GigiMascot variant="…"` | 7 biểu cảm GiGi |

---

## 3. Component Chung (`@/components/ui`)

Ảnh dưới mỗi mục được chụp từ chính component trong code, nên đúng với giao diện thật.

### 3.1. `Button`: nút bấm

<img src="./assets/components/button.png" alt="Button" width="865">

| Prop | Giá trị | Ghi chú |
|---|---|---|
| `variant` | `primary` · `secondary` · `accent` · `amber` · `dark` · `outline` · `ghost` · `danger` | Mặc định `secondary` |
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
- `amber`: hành động liên quan tới xu, phần thưởng.
- `dark`: hành động nổi bật đặt trên nền sáng hoặc ảnh (ví dụ banner).
- `danger`: xoá hoặc thao tác không hoàn tác được.

### 3.2. `IconButton`: nút chỉ có icon

<img src="./assets/components/icon-button.png" alt="IconButton" width="485">

```tsx
<IconButton icon="trash" label="Xoá" variant="danger" size="sm" onClick={onDelete} />
```

`label` bắt buộc: dùng làm tooltip và cho trình đọc màn hình. `variant`: `neutral` · `primary` · `success` · `warning` · `danger`.

### 3.3. `BackButton`: nút quay lại

<img src="./assets/components/back-button.png" alt="BackButton" width="154">

```tsx
<BackButton label="Quay lại" fallbackHref="/vi-xu" />
```

Quay lại trang trước. Nếu không có lịch sử thì chuyển tới `fallbackHref`.

### 3.4. `Badge`: nhãn trạng thái

<img src="./assets/components/badge.png" alt="Badge" width="687">

```tsx
<Badge variant="success">Hoạt động</Badge>
<Badge variant="error">Ngưng hoạt động</Badge>
<Badge variant="primary" icon={<StarIcon size={12} />}>PRO</Badge>
```

| `variant` | Dùng cho |
|---|---|
| `primary` | Nhấn mạnh dịu (`bg-gm-primary-soft text-gm-primary-ink`), dùng cho badge gói Plus, countdown, nhãn ưu tiên |
| `neutral` | Mặc định trung tính (`bg-gm-surface-muted text-gm-ink-secondary`), không viền gắt |
| `success` · `warning` · `error` | **Chỉ** dùng đúng trạng thái thành công / cảnh báo / lỗi |
| `score` | Điểm phù hợp AI trên `ProductCard` (`bg-gm-surface border-gm-outline text-gm-primary-ink`) |
| `discount` | Nhãn giảm giá đặt góc trên-trái ảnh `ProductCard` (`bg-gm-error text-white`, vd. `-21%`) |
| `time` · `tag` | Thời gian nổi bật (`bg-gm-primary text-white`) · Thẻ phụ trung tính |

### 3.5. `CoinBadge`, `InitialsAvatar`

<img src="./assets/components/coin-badge-avatar.png" alt="CoinBadge và InitialsAvatar" width="432">

```tsx
<CoinBadge amount={1200} size="md" showPlus href="/vi-xu" />
<InitialsAvatar initials="TD" size="md" />
```

### 3.6. `Modal`: mọi popup

<img src="./assets/components/modal.png" alt="Modal" width="640">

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

<img src="./assets/components/select.png" alt="Select" width="439">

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

<img src="./assets/components/date-picker.png" alt="DatePicker" width="400">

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

<img src="./assets/components/toast.png" alt="toast" width="520">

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

<img src="./assets/components/inline-alert.png" alt="InlineAlert" width="512">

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

<img src="./assets/components/empty-state.png" alt="EmptyState" width="448">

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

<img src="./assets/components/search-input.png" alt="SearchInput" width="512">

```tsx
<SearchInput value={query} placeholder="Tìm quà..." onChange={(e) => setQuery(e.target.value)} />
```

Trong Admin thì dùng `AdminSearchInput` (mục 4.2).

### 3.13. `BrandLoadingScreen`: màn chờ toàn trang

<img src="./assets/components/brand-loading.png" alt="BrandLoadingScreen" width="420">

```tsx
<BrandLoadingScreen tone="client" message="Đang tải dữ liệu" />
```

Có logo GiftMatch, vòng tròn tự điền và chấm nhảy. `tone`: `client` (trang người dùng) hoặc `admin`.

### 3.14. `ProductCard`: thẻ sản phẩm gợi ý

<img src="./assets/components/product-card.png" alt="ProductCard" width="608">

Thẻ quà ở trang người dùng theo chuẩn Figma (`3:119`): giảm giá `-X%` đặt góc trên-trái ảnh, nút tim yêu thích `36×36` góc trên-phải, điểm phù hợp `9.8/10` góc dưới-phải (nền trắng viền mảnh), tiêu đề giữ tối thiểu 2 dòng để giá các thẻ cùng hàng thẳng nhau, lời chúc trong hộp hồng nhạt chữ serif nghiêng `Lora`.

```tsx
// Dùng độc lập trong lưới Kho quà / Trang chủ
<ProductCard
  id="gift-1"
  title="Bộ quà Trà Thảo Mộc Đông Trùng Hạ Thảo"
  price={650_000}
  originalPrice={820_000}
  discountPercent={21}
  meaningQuote="Gửi gắm lời chúc sức khỏe bền lâu và sự thư thái mỗi ngày."
  merchantName="Shopee Mall"
/>

// Đặt bên trong card bọc lớn (như 3 phương án của MatchingResults): thêm `embedded` để không lồng 2 lớp viền/bóng
<ProductCard embedded id="gift-2" title="..." price={390_000} matchScore={9.8} />
```

Xem đủ props trong `src/components/ui/ProductCard.tsx`.

### 3.17. `Card`: khung thẻ bề mặt chuẩn

Dùng `Card` thay vì tự viết lại `rounded-[20px] border border-[#ECE6DA] bg-white shadow-...` trong feature:

```tsx
import { Card } from '@/components/ui';

<Card variant="default" padding="md">Nội dung card</Card>
<Card variant="interactive" padding="lg">Card có hiệu ứng hover nổi nhẹ</Card>
<Card variant="embedded" padding="none">Khung nhúng không viền không bóng</Card>
```

| Prop | Giá trị | Mặc định |
|---|---|---|
| `variant` | `default` · `elevated` · `muted` · `interactive` · `embedded` | `default` |
| `padding` | `none` · `sm` (`16px`) · `md` (`20px`) · `lg` (`24px/28px`) | `md` |
| `radius` | `md` (`20px`) · `lg` (`24px`) | `md` |
| `as` | `div` · `section` · `article` | `div` |

### 3.18. `DateTile`: ô lịch ngày/tháng biên tập

Hiển thị ngày (font `Lora Bold` ở cỡ `md`) và tháng viết hoa phía trên/dưới cho `EventCard` và `OccasionCard`:

```tsx
<DateTile day="13" month="TH11" size="sm" />
<DateTile day="24" month="THÁNG 12" size="md" tone="accent" />
```

### 3.19. `OccasionCard`: thẻ dịp lễ (`OccasionTile`)

Thẻ khám phá quà theo dịp lễ phong cách biên tập (không dùng icon clipart):

```tsx
<OccasionCard
  title="Giáng sinh"
  day="24"
  month="THÁNG 12"
  subtitle="Nến thơm, khăn len & hộp quà ấm áp"
  meta="124 gợi ý quà"
  isUpcoming
  countdownLabel="Còn 19 ngày"
  href="/products?occasion=giang-sinh"
/>
```

### 3.20. `EventCard`: thẻ sự kiện sắp tới

Card tách rời hiển thị ngày sự kiện, tên người nhận, nhãn đếm ngược và link `Tìm quà →`:

```tsx
<EventCard
  day="13"
  month="TH11"
  recipientName="Chị Lan"
  relationship="Chị gái"
  occasionTitle="Sinh nhật lần thứ 28"
  daysLeftLabel="Còn 3 ngày"
  isUrgent
  href="/goi-y-qua"
/>
```

### 3.21. `QuestCard`: thẻ nhiệm vụ hằng ngày

Card tách rời gồm ô squircle icon `44×44` (`bg-gm-primary-soft`), tiêu đề, mô tả, pill thưởng và vùng chân `footerLeft` / `footerRight`:

```tsx
<QuestCard
  icon={<AppIcon name="fire" size={20} />}
  title="Điểm danh mỗi ngày"
  description="Giữ chuỗi 7 ngày nhận rương quà 500 xu"
  rewardLabel="+50 Xu"
  footerLeft={<span>Chuỗi 3/7 ngày</span>}
  footerRight={<Badge variant="primary">✓ Đã nhận hôm nay</Badge>}
/>
```

### 3.22. `StatCard`: thẻ chỉ số thống kê

```tsx
<StatCard
  label="Tổng gợi ý tuần này"
  value="1.280"
  icon={<AppIcon name="sparkle" size={18} />}
  delta="+18%"
  deltaTone="success"
/>
```

### 3.15. `Chip`: viên lọc và nhãn

<img src="./assets/components/chip.png" alt="Chip" width="692">

Có `onClick` thì là nút bật/tắt (dùng cho bộ lọc), không có thì là nhãn tĩnh.

```tsx
{OCCASIONS.map((item) => (
  <Chip
    key={item.value}
    isSelected={occasion === item.value}
    onClick={() => setOccasion(item.value)}
  >
    {item.label}
  </Chip>
))}

<Chip tone="amber">Bán chạy</Chip>
```

| Prop | Ghi chú |
|---|---|
| `tone` | `default` · `neutral` · `amber` · `coral` · `navy` · `muted`. Mặc định `default` (nền trắng, có viền) |
| `isSelected` | Chip đang chọn (nền đen, chữ trắng), tự gắn `aria-pressed` |
| `icon` | Icon nhỏ đứng trước chữ |

Nhãn trạng thái nhỏ trong bảng (Hoạt động, Lỗi…) vẫn dùng `Badge`.

### 3.16. `TextField`: ô nhập có nhãn

<img src="./assets/components/text-field.png" alt="TextField" width="1000">

```tsx
<TextField
  id="recipient-name"
  label="Tên người nhận"
  required
  value={name}
  placeholder="VD: Mẹ"
  helperText="Tên này chỉ mình bạn thấy."
  error={errors.name}
  onChange={(e) => setName(e.target.value)}
/>
```

| Prop | Ghi chú |
|---|---|
| `id`, `label` | Bắt buộc. Nhãn gắn với ô nhập để trình đọc màn hình đọc được |
| `helperText` | Gợi ý dưới ô, bị thay bằng `error` khi có lỗi |
| `error` | Viền đỏ, chữ đỏ, tự gắn `aria-invalid` |
| `type` | `text` · `email` · `password` · `tel` · `url` · `number` · `search` |
| `leftIcon`, `rightSlot` | Icon trong ô, ví dụ `<AppIcon name="mail" size={18} />`; nút ở cuối ô, ví dụ nút ẩn/hiện mật khẩu |
| `hideLabel` | Ẩn nhãn khỏi giao diện nhưng vẫn giữ cho trình đọc màn hình (form chỉ dùng placeholder như màn đăng nhập) |
| `value`, `onChange`, `onBlur`, `name`, `placeholder`, `autoComplete`, `disabled`, `required` | Như `input` thường |

Form trong Admin vẫn dùng `AdminFormField` + `ADMIN_INPUT_CLASS` (mục 4.5).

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

<img src="./assets/components/admin-stat-card.png" alt="AdminStatCard" width="1125">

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

Tìm icon trong các bảng dưới, chép **tên** in dưới ảnh rồi dùng theo mẫu của nhóm đó. Không tải file SVG về dán thẳng vào code: mọi icon đều đã có sẵn trong component.

| Nhóm | Component | Dùng cho |
|---|---|---|
| Icon nét (63) | `AppIcon` | Nút, menu, ô nhập, trạng thái. Màu theo màu chữ |
| Icon tính năng (17) | `FeatureIcon` | Thẻ tính năng, màn giới thiệu. Nhiều màu, không đổi màu được |
| Mascot GiGi (7) | `GigiMascot` | Trạng thái trống, chờ, thông báo, logo thu nhỏ |
| Hình minh hoạ quà (8) | `GiftIllustration` | Ảnh thay thế khi sản phẩm chưa có ảnh |

### 5.1. Icon nét: `AppIcon`

```tsx
import { AppIcon } from '@/components/icons';

<AppIcon name="search" size={20} className="text-gm-ink-muted" />
```

- `size` mặc định 20, `strokeWidth` mặc định 2. Đổi màu bằng class `text-*`.
- Một số icon có tên riêng cho tiện: `PlusIcon`, `CloseIcon` (= `x`), `RefreshIcon`, `SearchIcon`, `CheckIcon`, `ChevronDownIcon`, `TrashIcon`…
- Tên khác Figma: `icon/arrow` → `arrow-right`, `icon/back` → `arrow-left`, `icon/chevron` → `chevron-right`.

|   |   |   |   |   |   |   |   |
|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| <img src="./assets/icons/line/alert.svg" width="48" alt="alert"><br>`alert` | <img src="./assets/icons/line/arrow-left.svg" width="48" alt="arrow-left"><br>`arrow-left` | <img src="./assets/icons/line/arrow-right.svg" width="48" alt="arrow-right"><br>`arrow-right` | <img src="./assets/icons/line/bag.svg" width="48" alt="bag"><br>`bag` | <img src="./assets/icons/line/bell.svg" width="48" alt="bell"><br>`bell` | <img src="./assets/icons/line/calendar.svg" width="48" alt="calendar"><br>`calendar` | <img src="./assets/icons/line/chart.svg" width="48" alt="chart"><br>`chart` | <img src="./assets/icons/line/chat.svg" width="48" alt="chat"><br>`chat` |
| <img src="./assets/icons/line/check.svg" width="48" alt="check"><br>`check` | <img src="./assets/icons/line/chevron-down.svg" width="48" alt="chevron-down"><br>`chevron-down` | <img src="./assets/icons/line/chevron-left.svg" width="48" alt="chevron-left"><br>`chevron-left` | <img src="./assets/icons/line/chevron-right.svg" width="48" alt="chevron-right"><br>`chevron-right` | <img src="./assets/icons/line/clock.svg" width="48" alt="clock"><br>`clock` | <img src="./assets/icons/line/coin.svg" width="48" alt="coin"><br>`coin` | <img src="./assets/icons/line/compare.svg" width="48" alt="compare"><br>`compare` | <img src="./assets/icons/line/copy.svg" width="48" alt="copy"><br>`copy` |
| <img src="./assets/icons/line/crown.svg" width="48" alt="crown"><br>`crown` | <img src="./assets/icons/line/edit.svg" width="48" alt="edit"><br>`edit` | <img src="./assets/icons/line/eye.svg" width="48" alt="eye"><br>`eye` | <img src="./assets/icons/line/eye-off.svg" width="48" alt="eye-off"><br>`eye-off` | <img src="./assets/icons/line/file-text.svg" width="48" alt="file-text"><br>`file-text` | <img src="./assets/icons/line/filter.svg" width="48" alt="filter"><br>`filter` | <img src="./assets/icons/line/fire.svg" width="48" alt="fire"><br>`fire` | <img src="./assets/icons/line/gift.svg" width="48" alt="gift"><br>`gift` |
| <img src="./assets/icons/line/globe.svg" width="48" alt="globe"><br>`globe` | <img src="./assets/icons/line/heart.svg" width="48" alt="heart"><br>`heart` | <img src="./assets/icons/line/history.svg" width="48" alt="history"><br>`history` | <img src="./assets/icons/line/home.svg" width="48" alt="home"><br>`home` | <img src="./assets/icons/line/image.svg" width="48" alt="image"><br>`image` | <img src="./assets/icons/line/info.svg" width="48" alt="info"><br>`info` | <img src="./assets/icons/line/link.svg" width="48" alt="link"><br>`link` | <img src="./assets/icons/line/list.svg" width="48" alt="list"><br>`list` |
| <img src="./assets/icons/line/lock.svg" width="48" alt="lock"><br>`lock` | <img src="./assets/icons/line/logout.svg" width="48" alt="logout"><br>`logout` | <img src="./assets/icons/line/mail.svg" width="48" alt="mail"><br>`mail` | <img src="./assets/icons/line/map-pin.svg" width="48" alt="map-pin"><br>`map-pin` | <img src="./assets/icons/line/minus.svg" width="48" alt="minus"><br>`minus` | <img src="./assets/icons/line/moon.svg" width="48" alt="moon"><br>`moon` | <img src="./assets/icons/line/package.svg" width="48" alt="package"><br>`package` | <img src="./assets/icons/line/phone.svg" width="48" alt="phone"><br>`phone` |
| <img src="./assets/icons/line/play.svg" width="48" alt="play"><br>`play` | <img src="./assets/icons/line/plus.svg" width="48" alt="plus"><br>`plus` | <img src="./assets/icons/line/power.svg" width="48" alt="power"><br>`power` | <img src="./assets/icons/line/qr.svg" width="48" alt="qr"><br>`qr` | <img src="./assets/icons/line/refresh.svg" width="48" alt="refresh"><br>`refresh` | <img src="./assets/icons/line/search.svg" width="48" alt="search"><br>`search` | <img src="./assets/icons/line/settings.svg" width="48" alt="settings"><br>`settings` | <img src="./assets/icons/line/share.svg" width="48" alt="share"><br>`share` |
| <img src="./assets/icons/line/sort.svg" width="48" alt="sort"><br>`sort` | <img src="./assets/icons/line/sparkle.svg" width="48" alt="sparkle"><br>`sparkle` | <img src="./assets/icons/line/star.svg" width="48" alt="star"><br>`star` | <img src="./assets/icons/line/tag.svg" width="48" alt="tag"><br>`tag` | <img src="./assets/icons/line/target.svg" width="48" alt="target"><br>`target` | <img src="./assets/icons/line/trash.svg" width="48" alt="trash"><br>`trash` | <img src="./assets/icons/line/truck.svg" width="48" alt="truck"><br>`truck` | <img src="./assets/icons/line/upload.svg" width="48" alt="upload"><br>`upload` |
| <img src="./assets/icons/line/user.svg" width="48" alt="user"><br>`user` | <img src="./assets/icons/line/users.svg" width="48" alt="users"><br>`users` | <img src="./assets/icons/line/wallet.svg" width="48" alt="wallet"><br>`wallet` | <img src="./assets/icons/line/wheel.svg" width="48" alt="wheel"><br>`wheel` | <img src="./assets/icons/line/wifi-off.svg" width="48" alt="wifi-off"><br>`wifi-off` | <img src="./assets/icons/line/x.svg" width="48" alt="x"><br>`x` | <img src="./assets/icons/line/menu.svg" width="48" alt="menu"><br>`menu` |  |

### 5.2. Icon tính năng: `FeatureIcon`

```tsx
import { FeatureIcon } from '@/components/icons';

<FeatureIcon name="lucky-spin" size={48} />
```

`size` mặc định 48.

|   |   |   |   |   |   |   |   |
|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| <img src="./assets/icons/feature/calendar.svg" width="72" alt="calendar"><br>`calendar` | <img src="./assets/icons/feature/cart.svg" width="72" alt="cart"><br>`cart` | <img src="./assets/icons/feature/coin.svg" width="72" alt="coin"><br>`coin` | <img src="./assets/icons/feature/delivery.svg" width="72" alt="delivery"><br>`delivery` | <img src="./assets/icons/feature/fate.svg" width="72" alt="fate"><br>`fate` | <img src="./assets/icons/feature/gift-card.svg" width="72" alt="gift-card"><br>`gift-card` | <img src="./assets/icons/feature/gift.svg" width="72" alt="gift"><br>`gift` | <img src="./assets/icons/feature/lucky-spin.svg" width="72" alt="lucky-spin"><br>`lucky-spin` |
| <img src="./assets/icons/feature/meaning.svg" width="72" alt="meaning"><br>`meaning` | <img src="./assets/icons/feature/people.svg" width="72" alt="people"><br>`people` | <img src="./assets/icons/feature/price-scan.svg" width="72" alt="price-scan"><br>`price-scan` | <img src="./assets/icons/feature/profile.svg" width="72" alt="profile"><br>`profile` | <img src="./assets/icons/feature/reminder.svg" width="72" alt="reminder"><br>`reminder` | <img src="./assets/icons/feature/streak.svg" width="72" alt="streak"><br>`streak` | <img src="./assets/icons/feature/swipe.svg" width="72" alt="swipe"><br>`swipe` | <img src="./assets/icons/feature/video.svg" width="72" alt="video"><br>`video` |
| <img src="./assets/icons/feature/wishlist.svg" width="72" alt="wishlist"><br>`wishlist` |  |  |  |  |  |  |  |

### 5.3. Mascot GiGi: `GigiMascot`

```tsx
import { GigiMascot } from '@/components/icons';

<GigiMascot variant="empty" size={120} alt="Chưa có người nhận" />
```

`size` mặc định 120. `mark` là logo thu nhỏ, đặt cạnh chữ GiftMatch (có sẵn bản rút gọn `<GigiMark />`).

|   |   |   |   |
|:---:|:---:|:---:|:---:|
| <img src="./assets/mascot/mark.svg" width="112" alt="mark"><br>`mark` | <img src="./assets/mascot/default.svg" width="112" alt="default"><br>`default` | <img src="./assets/mascot/happy.svg" width="112" alt="happy"><br>`happy` | <img src="./assets/mascot/thinking.svg" width="112" alt="thinking"><br>`thinking` |
| <img src="./assets/mascot/reminder.svg" width="112" alt="reminder"><br>`reminder` | <img src="./assets/mascot/empty.svg" width="112" alt="empty"><br>`empty` | <img src="./assets/mascot/coin.svg" width="112" alt="coin"><br>`coin` |  |

### 5.4. Hình minh hoạ quà: `GiftIllustration`

```tsx
import { GiftIllustration } from '@/components/icons';

<GiftIllustration name="tea" size={96} />
```

`size` mặc định 120. Mặc định chỉ để trang trí, truyền `alt` nếu hình mang nội dung.

|   |   |   |   |
|:---:|:---:|:---:|:---:|
| <img src="./assets/illustration/book.svg" width="112" alt="book"><br>`book` | <img src="./assets/illustration/box.svg" width="112" alt="box"><br>`box` | <img src="./assets/illustration/candle.svg" width="112" alt="candle"><br>`candle` | <img src="./assets/illustration/clock.svg" width="112" alt="clock"><br>`clock` |
| <img src="./assets/illustration/plant.svg" width="112" alt="plant"><br>`plant` | <img src="./assets/illustration/scarf.svg" width="112" alt="scarf"><br>`scarf` | <img src="./assets/illustration/tea.svg" width="112" alt="tea"><br>`tea` | <img src="./assets/illustration/vase.svg" width="112" alt="vase"><br>`vase` |

### 5.5. Thêm icon mới

- **Không cài thêm thư viện icon** (lucide, heroicons…).
- Thiếu icon nét: lấy SVG từ Figma (khung 24×24, nét 2px), thêm tên vào `AppIconName` và hình vào `lineIconMap` trong `src/components/icons/AppIcon.tsx`.
- Thêm ảnh xem trước vào `docs/assets/icons/line/` (chép một file có sẵn rồi thay phần `<path>`) và thêm một ô vào bảng 5.1 để cả team thấy.

---

## 6. Design Token: Màu Sắc, Bo Góc, Đổ Bóng & Font

Token khai báo đầy đủ trong `src/styles/global.css` (`@theme`), dùng trực tiếp như class Tailwind thường (`bg-gm-primary`, `text-gm-ink-muted`, `border-gm-outline`, `shadow-gm-card-sm`, `rounded-gm-card`, `font-serif`…):

| Token | Giá trị | Dùng cho |
|---|---|---|
| `gm-primary` · `gm-primary-hover` | `#EF6B5B` · `#D95D4C` | **Màu chính duy nhất của web**: nút chính, viền focus, mục đang chọn |
| `gm-primary-soft` · `gm-primary-ink` | `#FDE8E1` · `#D95D4C` | Nền nhạt của mục đang chọn, hộp quote lời chúc, squircle icon |
| `gm-coin` · `gm-coin-soft` · `gm-coin-ink` | `#F2B544` · `#FDF3D8` · `#7A5300` | Chỉ cho Xu & phần thưởng (tránh lạm dụng trang trí) |
| `gm-canvas` · `gm-surface` · `gm-surface-muted` | `#FCF9F2` · `#FFFFFF` · `#F3EFE6` | Nền trang kem ấm · Bề mặt card · Pill/nền trung tính |
| `gm-outline` | `#ECE6DA` | Viền mảnh `1px` cho card, đường kẻ bảng |
| `gm-ink` · `gm-ink-secondary` · `gm-ink-muted` | `#23272D` · `#4B5058` · `#7D828A` | Chữ chính · Chữ phụ · Chữ mờ / gạch ngang giá gốc |
| `gm-success` · `gm-success-soft` · `gm-border-success` | `#15803D` · `#E8F7EE` · `#BCE3CB` | Trạng thái thành công thực tế |
| `gm-warning` · `gm-error` · `gm-error-soft` | `#D97706` · `#C83E3B` · `#FEF2F2` | Trạng thái cảnh báo / lỗi thực tế / nhãn giảm giá `-X%` |
| `shadow-gm-card-sm` · `shadow-gm-card-hover` · `shadow-gm-modal` | — | Đổ bóng chuẩn theo cấp độ thẻ và modal |
| `rounded-gm-tile` · `rounded-gm-card` · `rounded-gm-card-lg` | `16px` · `20px` · `24px` | Bo góc chuẩn cho ô ngày, card tiêu chuẩn và card lớn |
| `font-sans` · `font-serif` | `Be Vietnam Pro` · `Lora` | Font chính toàn app · Font serif cho quote lời chúc & số ngày `DateTile` |

> ⚠️ Màu xanh `#0E7C6B` **không còn là màu nhấn** của Admin. Màn cũ nào còn dùng thì đổi sang `gm-primary` khi sửa. Không trộn nhiều màu badge sặc sỡ trên cùng một hàng card.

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

- [ ] Dùng `Card`, `DateTile`, `OccasionCard`, `EventCard`, `QuestCard`, `StatCard` có sẵn thay vì tự dựng khung card mới; đặt thẻ riêng rẽ (`gap-5`), không dính thành dải.
- [ ] Không lồng card-trong-card có viền/bóng kép (luôn truyền `embedded` cho `ProductCard` nằm trong wrapper).
- [ ] Không phối màu cầu vồng trên cùng một nhóm card/badge; màu lấy từ token `gm-*` trong `src/styles/global.css`.
- [ ] Không còn `<select>`, `<input type="date">`, popup `fixed inset-0` hay `<table>` tự dựng (trong Admin).
- [ ] Thông báo dùng `toast`, xác nhận xoá dùng `AdminConfirmDialog` / `Modal`.
- [ ] Không ghi đè màu nút. Sửa component chung thì đã chạy lại test: `npx vitest run --project ui`.
- [ ] Đã chạy `npm run check:types` và `npm run lint`.
