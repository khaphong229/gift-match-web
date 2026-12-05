# 🎨 Hướng Dẫn Viết File Design Giao Diện

> **Dành cho:** Toàn bộ Frontend Team & Designer khi dựng hoặc nâng cấp màn hình GiftMatch
> **Figma chuẩn:** [GiftMatch Design System & Screens](https://www.figma.com/design/zH7V6DbZgkctgiwtr8ggSJ) (`01 — Design System`, `02 — Client App Screens`, `03 — Admin Portal Screens`)
> **Token & Component code:** `src/styles/global.css` · `@/components/ui`
> **Đọc kèm:** [component-chung.md](./component-chung.md), [huong-dan-code.md](./huong-dan-code.md)

---

## 1. Vì Sao Giao Diện Hiện Tại Trông "AI"?

Giao diện "trông AI" không phải vì một lỗi lớn, mà vì **nhiều quyết định mặc định cộng lại**: chỗ nào cũng bo tròn, chữ nào cũng đậm, card nào cũng có bóng, mọi thứ được nhấn mạnh như nhau nên không có gì nổi bật.

Số liệu đo trên `src/**/*.tsx` (12/2026):

| Dấu hiệu | Hiện trạng | Hệ quả |
|---|---|---|
| Mã màu viết cứng `bg-[#...]` | **~4.000 chỗ** | Token `gm-*` có nhưng gần như không dùng, màu lệch nhau từng màn |
| Bo góc | **11 giá trị** (`rounded-lg/xl/2xl/3xl`, `[12px]`, `[20px]`, `[24px]`, `[28px]`, `[32px]`…) | Mắt thấy "mềm nhũn", không có nhịp |
| Độ đậm chữ | `bold` 783, `extrabold` 248, `black` 57 | Không còn thứ bậc: cái gì cũng là tiêu đề |
| Cỡ chữ lẻ | `text-[10px]`, `[11px]`, `[13px]`, `[15px]`, `[26px]` | Thang chữ không có quy luật |
| Nhãn `uppercase tracking-wider` | ~77 chỗ | Kiểu "eyebrow label" rất đặc trưng của template AI |
| Bóng đổ | 10+ kiểu, nhiều bóng tự chế | Card nổi lềnh bềnh, thiếu chiều sâu thật |
| Font | Chưa khai báo font riêng | Dùng font hệ thống, không có cá tính |
| Hiệu ứng | `backdrop-blur`, `gradient`, nhiều animation nảy | Cảm giác "demo", không phải sản phẩm |

### Danh sách "mùi AI" cần tránh

- [ ] Card bo `rounded-2xl/3xl` + `shadow` + viền + nền trắng **cùng lúc**
- [ ] Mọi tiêu đề đều `font-bold` trở lên; số liệu dùng `font-black`
- [ ] Nhãn nhỏ viết HOA, giãn chữ, màu xám phía trên tiêu đề
- [ ] Icon đặt trong ô vuông/tròn màu nhạt ở **mọi** item danh sách
- [ ] Lưới 3 card đều nhau "Tính năng 1 / 2 / 3" với icon + tiêu đề + 2 dòng mô tả
- [ ] Gradient tím–hồng, nền blur, emoji ✨🎁🚀 trang trí trong UI
- [ ] Mọi khối căn giữa, khoảng trắng đều nhau, không có điểm nhấn
- [ ] Copy chung chung: "Khám phá ngay", "Trải nghiệm tuyệt vời", "Dễ dàng – Nhanh chóng"
- [ ] Badge/pill khắp nơi, mỗi cái một màu

**Nguyên tắc sửa:** *bớt đi thay vì thêm vào.* Mỗi màn chỉ có **một** thứ được nhấn mạnh nhất.

---

## 2. Quy Trình Làm Design (4 bước)

```
1. Brief     → Màn này giải quyết việc gì, cho ai, đo bằng gì     (Mẫu A)
2. Token     → Chốt màu, chữ, khoảng cách, bo góc, bóng cho cả app (Mẫu B)  ← làm 1 lần
3. Screen    → Đặc tả từng màn: bố cục, trạng thái, nội dung thật (Mẫu C)
4. Review    → Soát theo checklist trước khi chuyển code          (Mẫu D)
```

Thứ tự bắt buộc: **chưa chốt Token thì không vẽ màn hình.** Làm lại 40 màn mà không có token thì kết quả vẫn lệch như bây giờ.

File design đặt tại `docs/design/<ten-man>.md`, mockup HTML đặt cạnh (như `docs/user/V1-*.html` hiện có).

---

## 3. Mẫu A — Design Brief (mỗi màn / mỗi luồng)

Copy khối dưới vào `docs/design/<ten-man>.md`:

```markdown
# <Tên màn> — Design Brief

## Bối cảnh
- **Người dùng:** <ai, đang ở đâu trong hành trình, thiết bị chính>
- **Họ đến đây để:** <1 câu, động từ cụ thể. VD: "chọn 1 món quà trong 30 giây">
- **Họ rời đi khi:** <hành động thành công là gì>

## Mục tiêu
- **Hành động chính (1 duy nhất):** <VD: "Thêm vào danh sách ước">
- **Hành động phụ (tối đa 2):** <...>
- **Chỉ số:** <VD: tỉ lệ bấm "Gợi ý quà" > 40%>

## Nội dung (dùng dữ liệu thật, không Lorem)
| Khối | Nội dung | Ưu tiên (1–3) |
|---|---|---|
| ... | ... | 1 |

## Ràng buộc
- Màn hình nhỏ nhất: 360px. Có bản desktop: <có/không>
- Component có sẵn bắt buộc dùng: <Button, Modal, ProductCard…>
- Trạng thái cần vẽ: mặc định / đang tải / rỗng / lỗi / không có quyền

## Không làm
- <những thứ cố ý bỏ ra để màn gọn>
```

**Mẹo từ kinh nghiệm:** brief tốt là brief mà người đọc có thể nói ngay *"nếu chỉ giữ 1 thứ trên màn này thì đó là ___"*. Nếu không trả lời được, đừng vẽ.

---

## 4. Design Tokens Chính Thức & Cách Tích Hợp

Bộ token dưới đây đã được đồng bộ 1-1 giữa Figma (`01 — Design System`) và `src/styles/global.css` (`@theme`) trên nhánh `dev`. **Cấm** viết mã màu cứng hay kích thước bóng/bo góc tự chế khi đã có token tương ứng.

### Bảng màu (Warm Cream · Charcoal · Single Coral Accent)

| Nhóm | Token (`gm-*`) | Giá trị | Dùng cho |
|---|---|---|---|
| Thương hiệu (≤ 10% màn) | `gm-primary` | `#EF6B5B` | Nút chính duy nhất, chấm tiến độ, trạng thái đang chọn |
| Thương hiệu (nhấn chữ/hover) | `gm-primary-ink` / `gm-primary-hover` | `#D95D4C` | Chữ trên nền `gm-primary-soft`, link mũi tên, hover nút chính |
| Thương hiệu (nền dịu) | `gm-primary-soft` | `#FDE8E1` | Ô squircle icon, hộp quote lời chúc, pill nhấn dịu không viền |
| Nền trang | `gm-canvas` | `#FCF9F2` | Nền tổng thể toàn ứng dụng & `DateTile` mặc định |
| Bề mặt card | `gm-surface` | `#FFFFFF` | Card chính, Modal, ô `MatchScore` trên `ProductCard` |
| Bề mặt phụ | `gm-surface-muted` | `#F3EFE6` | Pill trung tính, thanh cam kết, nút disabled |
| Viền / Đường chia | `gm-outline` | `#ECE6DA` | Viền mảnh `1px` cho card, divider |
| Chữ | `gm-ink` · `gm-ink-secondary` · `gm-ink-muted` | `#23272D` · `#4B5058` · `#7D828A` | Tiêu đề/giá · Mô tả · Meta/gợi ý |
| Trạng thái & Xu | `gm-coin*` · `gm-success*` · `gm-warning` · `gm-error*` | `#F2B544` · `#15803D`/`#E8F7EE` · `#D97706` · `#C83E3B`/`#FEF2F2` | Chỉ dùng đúng ngữ cảnh Xu, Thành công, Lỗi, tag giảm giá `-21%` |

### Font, Bo Góc & Đổ Bóng Đã Khai Báo Trong `src/styles/global.css`

```css
@theme {
  --font-sans: var(--font-be-vietnam-pro), ui-sans-serif, system-ui, -apple-system, sans-serif;
  --font-serif: var(--font-lora), Georgia, serif;

  /* Brand & Neutrals */
  --color-gm-primary: #ef6b5b;
  --color-gm-primary-hover: #d95d4c;
  --color-gm-primary-soft: #fde8e1;
  --color-gm-primary-ink: #d95d4c;
  --color-gm-canvas: #fcf9f2;
  --color-gm-surface: #ffffff;
  --color-gm-surface-muted: #f3efe6;
  --color-gm-outline: #ece6da;
  --color-gm-ink: #23272d;
  --color-gm-ink-secondary: #4b5058;
  --color-gm-ink-muted: #7d828a;

  /* Semantic Soft & Borders */
  --color-gm-success-soft: #e8f7ee;
  --color-gm-error-soft: #fef2f2;
  --color-gm-border-gold: #e5c687;
  --color-gm-border-success: #bce3cb;

  /* Elevation & Radii */
  --shadow-gm-card-sm: 0 1px 2px rgba(28, 31, 38, 0.05), 0 4px 14px rgba(28, 31, 38, 0.05);
  --shadow-gm-card-hover: 0 8px 24px rgba(28, 31, 38, 0.09);
  --shadow-gm-modal: 0 20px 50px rgba(28, 31, 38, 0.14);

  --radius-gm-tile: 16px;
  --radius-gm-card: 20px;
  --radius-gm-card-lg: 24px;
}
```

### Quy Tắc Tích Hợp UI/UX Đã Chốt Cho Toàn Team

1. **Một bảng màu thống nhất — không để "mỗi card một màu"**:
   - Không phối xanh lá / vàng / hồng / đỏ cùng lúc trên một hàng card hay bộ badge. Bỏ viền màu gắt quanh pill (`border-gm-outline` hoặc không viền).
   - Mỗi màn hình/nhóm card chỉ giữ **một điểm nhấn Coral duy nhất** (ví dụ: dịp gần nhất `Còn 3 ngày`, nút CTA chính, hoặc gói đề xuất).
2. **Tách card độc lập thay vì dải dính liền**:
   - Các khối như **Nhiệm vụ hôm nay** (`QuestCard`) và **Sự kiện sắp tới** (`EventCard`) phải tách thành từng card rời có khoảng cách (`gap-5`), không gộp chung một khung dài ngăn bằng vạch dọc.
3. **Không dùng icon clipart "nhựa" cho card biên tập**:
   - Card dịp lễ (`OccasionCard`), sự kiện (`EventCard`) dùng **`DateTile`** (lịch ngày/tháng với số font `Lora Bold`) thay cho minh hoạ đồ chơi.
   - Các ô icon tính năng trong banner/quest ưu tiên icon nét mảnh `AppIcon` (`1.5px`) đặt trong ô squircle đồng nhất `bg-gm-primary-soft text-gm-primary-ink`.
4. **Không lồng card-trong-card (`double border/shadow`)**:
   - Khi bọc `ProductCard` bên trong một card lớn hơn (ví dụ 3 phương án ở `MatchingResults`), luôn truyền prop `embedded` (`<ProductCard embedded ... />`) để tắt nền/viền/bóng trùng lặp, đồng thời căn chiều cao các cột bằng nhau (`items-stretch`, CTA đẩy xuống đáy bằng `mt-auto`).
5. **Thứ tự & vị trí nội dung Trang chủ (`/trang-chu`)**:
   - Đưa `Hero` lên đầu, ngay dưới là `Nhiệm vụ hôm nay` (kèm link `Ví xu của bạn →`), rồi `Sự kiện sắp tới`, `Quà tặng xu hướng`, và đặt **Quà theo dịp lễ (`HomeOccasionGifts`)** ở phần dưới cùng (trước quote banner) để giữ nhịp khám phá mạch lạc.
6. **Đồng nhất Brand Mark & Tách luồng Thanh toán**:
   - Toàn bộ `UserHeader`, trang Auth và `AdminSidebar` dùng thống nhất `GigiMark` (`Icon / GigiMark` trên Figma).
   - Tách riêng màn **Bảng giá (`/goi-cao-cap`)** và màn **Thanh toán QR payOS (`/thanh-toan`)**, không nhồi bảng giá và ô QR vào cùng 1 hàng 3 cột.

Sau đó thay dần khi sửa feature cũ: `bg-[#EF6B5B]` → `bg-gm-primary`, `bg-[#FCF9F2]` → `bg-gm-canvas`, `border-[#ECE6DA]` → `border-gm-outline`, `text-[#23272D]` → `text-gm-ink`.

---

## 5. Mẫu C — Đặc Tả Màn Hình

```markdown
# <Tên màn> — Screen Spec
Mockup: docs/user/<file>.html · Route: /<route> · Brief: ./<ten-man>-brief.md

## 1. Thứ bậc thị giác (đọc từ trên xuống)
1. <Thứ người dùng thấy ĐẦU TIÊN — chỉ 1>
2. <Thứ hai>
3. <Phần còn lại — được phép mờ đi>

## 2. Bố cục
| Breakpoint | Lưới | Lề | Ghi chú |
|---|---|---|---|
| < 640 | 1 cột | 16px | Nút chính dính đáy |
| 640–1024 | 2 cột | 24px | |
| ≥ 1024 | max-w 1120, 12 cột | auto | Sidebar 280px |

## 3. Khối nội dung
### <Tên khối>
- Component: <ProductCard / tự dựng — nếu tự dựng, giải thích vì sao>
- Token: nền gm-surface · viền gm-outline · radius-lg · padding 16
- Chữ: tiêu đề `subtitle`, mô tả `body` gm-ink-secondary
- Tương tác: hover → viền gm-ink-muted (120ms); bấm → điều hướng /...

## 4. Trạng thái
| Trạng thái | Hiển thị | Copy (key i18n) |
|---|---|---|
| Đang tải | Skeleton đúng hình khối thật, không spinner giữa màn | — |
| Rỗng | EmptyState + 1 hành động | `XxxPage.empty_title` |
| Lỗi | InlineAlert phía trên danh sách | `XxxPage.error_load` |
| Thành công | toast.success | `XxxPage.toast_saved` |

## 5. Nội dung chữ
- Viết như người thật nói. "Chưa có người nhận nào" thay vì "Không tìm thấy dữ liệu".
- Nút = động từ + đối tượng: "Lưu thay đổi", không "Xác nhận".
- Sentence case, không chấm than, không emoji.

## 6. Khả năng truy cập
- Vùng bấm ≥ 44×44px · Tương phản chữ ≥ 4.5:1 · Focus ring rõ ràng · Có aria-label cho nút icon

## 7. Câu hỏi còn mở
- <...>
```

---

## 6. Mẫu D — Checklist Review Trước Khi Chuyển Code

**Thứ bậc**
- [ ] Nheo mắt nhìn màn hình: thấy ngay 1 điểm nhấn chính?
- [ ] Chỉ 1 nút `primary` trên mỗi vùng nhìn
- [ ] Không quá 3 cỡ chữ trên một màn

**Token**
- [ ] Không có mã màu cứng, không có `rounded-[..px]`, `text-[..px]`, `shadow-[...]`
- [ ] Độ đậm chỉ 400/500/600
- [ ] Card dùng viền HOẶC bóng, không cả hai

**Cá tính (chống "mùi AI")**
- [ ] Ít nhất 1 chi tiết riêng của Gift Match (ảnh quà thật, mascot, cách trình bày xu…) thay vì icon chung chung
- [ ] Bố cục có nhịp: khối to/nhỏ, khoảng cách rộng/hẹp — không phải lưới card đều tăm tắp
- [ ] Màu thương hiệu ≤ 10% diện tích
- [ ] Không gradient, blur, emoji trang trí
- [ ] Copy cụ thể, có số liệu thật ("12 món dưới 500k" thay vì "Nhiều lựa chọn")

**Hoàn thiện**
- [ ] Đủ trạng thái: tải / rỗng / lỗi / thành công
- [ ] Đã xem ở 360px và 1280px
- [ ] Đã xem với tên dài, số tiền lớn, danh sách 0 / 1 / 100 phần tử
- [ ] Mọi chữ hiển thị có key i18n

---

## 7. Tiến Độ & Hướng Dẫn Tích Hợp Cho Toàn Team

| Giai đoạn | Trạng thái | Chi tiết đã triển khai trên `dev` |
|---|---|---|
| 1. Nền móng Token | ✅ Đã xong | Token `@theme` (`gm-*`, `shadow-gm-*`, `radius-gm-*`, `Be Vietnam Pro` + `Lora`) trong `src/styles/global.css` |
| 2. Bộ Component Card & UI | ✅ Đã xong | `Card`, `DateTile`, `OccasionCard`, `EventCard`, `QuestCard`, `StatCard` + nâng cấp `Badge`, `ProductCard` (`embedded`) trong `@/components/ui` |
| 3. Màn trọng điểm người dùng | ✅ Đã xong | Đồng bộ Trang chủ (`/trang-chu`), Kết quả gợi ý (`/goi-y-qua`), Gói thành viên (`/goi-cao-cap`) và Thanh toán QR (`/thanh-toan`) |
| 4. Lan rộng sang các feature còn lại | 🔄 Tiếp tục | Mỗi PR sửa 1 feature: thay wrapper tự dựng bằng `Card` / `StatCard`, thay mã hex cứng bằng `gm-*`, kiểm tra bảng màu dịu |
| 5. Admin Portal | 🔄 Tiếp tục | Giữ đồng bộ với Figma `03 — Admin Portal Screens` (16 màn), dùng `AdminStatCard`, `AdminTable`, `AdminPagination`, `AdminConfirmDialog` |

### Quy trình 3 bước khi áp Design System vào một màn hình mới

1. **Import component có sẵn** từ `@/components/ui` (`Card`, `DateTile`, `OccasionCard`, `EventCard`, `QuestCard`, `StatCard`, `ProductCard`, `Button`, `Badge`, `Chip`) thay vì tự viết `div rounded-[...] border-[#...]`.
2. **Áp token Tailwind `gm-*`** (`bg-gm-canvas`, `bg-gm-surface`, `border-gm-outline`, `text-gm-ink`, `shadow-gm-card-sm`, `rounded-gm-card`) — giữ bảng màu dịu, chỉ 1 điểm nhấn `bg-gm-primary` / `text-gm-primary-ink` trên mỗi vùng nhìn.
3. **Kiểm tra trước khi commit**: chạy `npm run check:types`, `npm run lint` và `npx vitest run` cho test liên quan.

**Lệnh soát nhanh mã màu cứng còn lại cần dọn dần:**

```bash
grep -rEc "(bg|text|border)-\[#" src --include=*.tsx | awk -F: '{s+=$2} END {print s}'
```

---

## 8. Nguồn Tham Khảo Tốt

- Cách sản phẩm thật làm: Linear, Stripe Dashboard, Airbnb, Shopee/Tiki (cho nhịp thương mại điện tử VN)
- Refactoring UI (Adam Wathan & Steve Schoger): thứ bậc, khoảng cách, màu xám
- WCAG 2.2: tương phản và vùng bấm
