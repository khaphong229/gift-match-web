# 🎨 Hướng Dẫn Viết File Design Giao Diện

> **Dành cho:** Designer và Frontend Team khi làm lại giao diện Gift Match
> **Mục đích:** Có một bộ mẫu chung để viết bản design (brief → token → màn hình → review), giúp giao diện bớt "trông như AI làm" và nhất quán giữa các màn.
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

## 4. Mẫu B — Design Tokens (làm 1 lần cho cả app)

Đây là phần quan trọng nhất. Token chốt xong → khai báo trong `src/styles/global.css` (`@theme`) → **cấm** dùng giá trị ngoài token.

```markdown
# Gift Match — Design Tokens v2

## 1. Màu
### Thương hiệu (dùng TIẾT KIỆM: ≤ 10% diện tích màn)
| Token | Giá trị | Dùng cho |
|---|---|---|
| gm-primary | #EF6B5B | Nút chính, link đang chọn. KHÔNG dùng làm nền khối lớn |
| gm-primary-ink | #D95D4C | Hover/pressed của primary, chữ trên nền soft |
| gm-primary-soft | #FDE8E1 | Nền chọn, highlight nhẹ |
| gm-coin | #F2B544 | Chỉ cho xu / phần thưởng |

### Trung tính (chiếm ~85% giao diện)
| Token | Giá trị | Dùng cho |
|---|---|---|
| gm-canvas | #FCF9F2 | Nền trang |
| gm-surface | #FFFFFF | Card, sheet |
| gm-outline | #ECE6DA | Viền, đường chia |
| gm-ink | #23272D | Chữ chính |
| gm-ink-secondary | #4B5058 | Chữ phụ |
| gm-ink-muted | #7D828A | Ghi chú, placeholder (kiểm tra tương phản ≥ 4.5:1) |

### Trạng thái
success / warning / error — chỉ dùng cho trạng thái thật, không dùng trang trí.

## 2. Chữ
- Font: <VD: "Be Vietnam Pro" hoặc "Inter" — phải hỗ trợ tiếng Việt đầy đủ dấu>
- Chỉ 3 độ đậm: 400 (thường), 500 (nhấn nhẹ), 600 (tiêu đề). BỎ 700/800/900.

| Token | Cỡ / dòng | Đậm | Dùng cho |
|---|---|---|---|
| display | 28 / 34 | 600 | Tiêu đề trang (1 lần/màn) |
| title | 20 / 28 | 600 | Tiêu đề khối |
| subtitle | 16 / 24 | 500 | Tiêu đề card |
| body | 15 / 22 | 400 | Nội dung chính |
| caption | 13 / 18 | 400 | Ghi chú, meta |
| micro | 12 / 16 | 500 | Badge, số đếm (tối thiểu — KHÔNG dưới 12px) |

Cấm `uppercase` + `tracking-wider` cho nhãn tiếng Việt (chữ hoa có dấu khó đọc).

## 3. Khoảng cách — thang 4px
4 · 8 · 12 · 16 · 24 · 32 · 48 · 64
- Trong component: 8–16. Giữa các khối: 24–32. Giữa các section: 48+.
- Khoảng cách KHÁC NHAU tạo nhóm; khoảng cách đều nhau = không có nhóm.

## 4. Bo góc — chỉ 4 giá trị
| Token | Giá trị | Dùng cho |
|---|---|---|
| radius-sm | 6px | Input, badge, chip |
| radius-md | 10px | Nút, card nhỏ |
| radius-lg | 16px | Card lớn, modal, bottom sheet |
| radius-full | 9999px | Avatar, nút icon tròn |

## 5. Độ sâu — chọn VIỀN hoặc BÓNG, không cả hai
| Token | Giá trị | Dùng cho |
|---|---|---|
| (mặc định) | border 1px gm-outline, không bóng | Card trong danh sách |
| elevation-1 | 0 1px 2px rgba(35,39,45,.06) | Card nổi trên nền ảnh |
| elevation-2 | 0 8px 24px rgba(35,39,45,.10) | Dropdown, popover |
| elevation-3 | 0 16px 48px rgba(35,39,45,.16) | Modal |

## 6. Chuyển động
- Thời lượng: 120ms (hover), 200ms (mở/đóng), 300ms (chuyển màn).
- Easing: cubic-bezier(.2,0,0,1). Không dùng hiệu ứng nảy (overshoot) cho UI thường;
  chỉ giữ cho khoảnh khắc thưởng (nhận xu, ghép quà thành công).
- Tôn trọng prefers-reduced-motion.

## 7. Icon
- 1 bộ duy nhất, nét 1.5px, cỡ 16/20/24.
- Icon đứng trần cạnh chữ; chỉ đóng khung khi icon LÀ nút bấm.
```

### Cách áp vào code

```css
/* src/styles/global.css */
@theme {
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 16px;

  --text-display: 28px;  --text-display--line-height: 34px;
  --text-title: 20px;    --text-title--line-height: 28px;
  --text-body: 15px;     --text-body--line-height: 22px;
  --text-caption: 13px;  --text-caption--line-height: 18px;

  --shadow-elevation-1: 0 1px 2px rgb(35 39 45 / 0.06);
  --shadow-elevation-2: 0 8px 24px rgb(35 39 45 / 0.1);
  --shadow-elevation-3: 0 16px 48px rgb(35 39 45 / 0.16);
}
```

Sau đó thay dần: `bg-[#EF6B5B]` → `bg-gm-primary`, `rounded-[24px]` → `rounded-lg`, `text-[11px] font-black` → `text-micro font-medium`.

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

## 7. Lộ Trình Làm Lại Giao Diện Đề Xuất

| Giai đoạn | Việc | Kết quả |
|---|---|---|
| 1. Nền móng | Chốt Mẫu B, chọn font, khai báo `@theme`, thêm lint chặn giá trị tuỳ ý | Token v2 |
| 2. Component chung | Sửa `Button`, `Badge`, `Modal`, `ProductCard`, `EmptyState` theo token | `components/ui` sạch |
| 3. Màn trọng điểm | Trang chủ → Gợi ý quà → Kết quả → Chi tiết sản phẩm (luồng doanh thu) | 4 màn mẫu |
| 4. Lan rộng | Các màn còn lại, mỗi PR 1 feature, thay màu cứng bằng token | Hết `bg-[#...]` |
| 5. Admin | Áp cùng token, mật độ cao hơn (body 14px, padding 12) | Đồng bộ |

**Lệnh soát nhanh tiến độ:**

```bash
grep -rEc "(bg|text|border)-\[#" src --include=*.tsx | awk -F: '{s+=$2} END {print s}'   # màu cứng còn lại
grep -rEo "rounded-\[[^]]+\]|text-\[[0-9]+px\]" src --include=*.tsx | wc -l              # giá trị tuỳ ý
grep -rEo "font-(extrabold|black)" src --include=*.tsx | wc -l                          # chữ quá đậm
```

Mục tiêu: cả ba lệnh về **0**.

---

## 8. Nguồn Tham Khảo Tốt

- Cách sản phẩm thật làm: Linear, Stripe Dashboard, Airbnb, Shopee/Tiki (cho nhịp thương mại điện tử VN)
- Refactoring UI (Adam Wathan & Steve Schoger): thứ bậc, khoảng cách, màu xám
- WCAG 2.2: tương phản và vùng bấm
