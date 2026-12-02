/**
 * Hàm tiện ích dùng chung cho phân hệ Catalog & Daily Discovery (M03, M07, ADM04).
 */

import { ApiError } from '@/libs/AxiosClient';

const ERROR_CODE_VI_MAP: Record<string, string> = {
  INVALID_PRODUCT_PRICE: 'Giá bán hoặc giá gốc phải là số nguyên dương hợp lệ.',
  MISSING_PRODUCT_MEANING: 'Thông điệp ý nghĩa món quà là trường bắt buộc (tối đa 300 ký tự).',
  INVALID_PRODUCT_URL: 'Đường dẫn sản phẩm và ảnh đại diện bắt buộc sử dụng giao thức https://.',
  DUPLICATE_SKU: 'Mã SKU hoặc đường dẫn sản phẩm đã tồn tại trong kho (kể cả bản đã xóa mềm).',
  INVALID_CSV_FORMAT:
    'Định dạng CSV chưa hợp lệ. Vui lòng kiểm tra cột bắt buộc và dữ liệu từng dòng.',
  FORBIDDEN_ADMIN_ONLY:
    'Tài khoản hiện tại không có quyền Quản trị viên (ADMIN) để thực hiện thao tác này.',
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại bằng tài khoản Admin.',
  PRODUCT_NOT_FOUND: 'Không tìm thấy sản phẩm trong kho quà tặng.',
  WISHLIST_ITEM_ALREADY_EXISTS: 'Món quà này đã có sẵn trong Danh sách ước của bạn.',
};

/**
 * Kiểm tra đường dẫn URL có hợp lệ và sử dụng đúng giao thức https:// hay không.
 *
 * @param rawUrl - Chuỗi URL cần xác minh.
 * @returns `true` nếu URL dùng giao thức https:// an toàn.
 */
export const isSafeHttpsUrl = (rawUrl?: string | null): boolean => {
  if (!rawUrl || rawUrl.trim().length === 0) {
    return false;
  }
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

/**
 * Chuyển mã sàn thương mại điện tử thành tên hiển thị thân thiện.
 *
 * @param merchantSource - Mã sàn từ backend (SHOPEE, TIKTOK, LAZADA).
 * @returns Nhãn hiển thị trên giao diện.
 */
export const formatMerchantDisplayName = (merchantSource?: string | null): string => {
  const normalized = (merchantSource ?? '').trim().toUpperCase();
  if (normalized === 'SHOPEE') {
    return 'Shopee Mall';
  }
  if (normalized === 'TIKTOK') {
    return 'TikTok Shop';
  }
  if (normalized === 'LAZADA') {
    return 'Lazada Mall';
  }
  return normalized || 'Đối tác';
};

/**
 * Tính phần trăm giảm giá làm tròn giữa giá gốc và giá bán hiện tại.
 *
 * @param price - Giá bán hiện tại (VND).
 * @param originalPrice - Giá gốc trước giảm (VND).
 * @returns Phần trăm giảm giá hoặc undefined nếu không giảm.
 */
export const computeDiscountPercent = (
  price: number,
  originalPrice?: number | null,
): number | undefined => {
  if (typeof originalPrice !== 'number' || originalPrice <= price || price <= 0) {
    return undefined;
  }
  const pct = Math.round(((originalPrice - price) / originalPrice) * 100);
  return pct > 0 ? pct : undefined;
};

/**
 * Chuẩn hóa lỗi API từ Backend sang thông điệp tiếng Việt rõ ràng kèm mã errorCode.
 *
 * @param error - Đối tượng lỗi bắt được từ Axios / Thunk.
 * @param fallback - Thông điệp dự phòng khi không xác định nguyên nhân.
 * @returns Thông điệp hiển thị và mã errorCode nếu có.
 */
export const resolveCatalogErrorMessage = (
  error: unknown,
  fallback: string,
): { message: string; code?: string } => {
  if (error instanceof ApiError) {
    const mappedMessage = error.code ? ERROR_CODE_VI_MAP[error.code] : undefined;
    const message = error.message.trim().length > 0 ? error.message : (mappedMessage ?? fallback);
    return {
      message:
        mappedMessage && error.message.startsWith('Request failed') ? mappedMessage : message,
      code: error.code,
    };
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return { message: error.message };
  }
  return { message: fallback };
};

/**
 * Tạo nội dung CSV mẫu hợp lệ có SKU không trùng để kiểm thử tính năng Import CSV 2 bước.
 *
 * @param batchSuffix - Hậu tố phân biệt giữa các lần nạp mẫu.
 * @returns Chuỗi CSV đạt chuẩn SVC-2.
 */
export const buildSampleImportCsv = (batchSuffix: string): string =>
  [
    'sku,name,price,originalPrice,thumbnailUrl,affiliateUrl,merchantSource,customMeaningText,tagSlugs,meaningSlugs',
    `GM-CSV-${batchSuffix}-A,Hộp Quà Trà Sen Hồ Tây Thượng Hạng,290000,360000,https://images.unsplash.com/photo-1544787219-7f47ccb76574,https://shopee.vn/giftmatch-tra-sen-${batchSuffix.toLowerCase()},SHOPEE,Chúc người thân luôn bình an và thư thái bên chén trà thơm,tra-thao-moc|mother,suc-khoe|biet-on`,
    `GM-CSV-${batchSuffix}-B,Nến Thơm Tinh Dầu Oải Hương Hũ Gốm Thủ Công,215000,260000,https://images.unsplash.com/photo-1602607688652-41a647a91cc0,https://shop.tiktok.com/giftmatch-nen-thom-${batchSuffix.toLowerCase()},TIKTOK,Ánh nến ấm áp mang lại giấc ngủ ngon và bình yên mỗi tối,nen-thom|partner,yeu-thuong|binh-an`,
  ].join('\n');
