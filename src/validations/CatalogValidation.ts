/**
 * Zod v4 validation schemas cho phân hệ quản trị Catalog & Discovery (M03 & M07).
 */

import * as z from 'zod';

const MAX_PRICE_VND = 999_999_999_999;

const isValidHttpsUrl = (value: string): boolean => {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const isSpecificProductHttpsUrl = (value: string): boolean => {
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== 'https:') {
      return false;
    }
    const cleanPath = parsed.pathname.replaceAll(/\/+$/gu, '');
    return cleanPath.length > 0 || parsed.search.length > 0;
  } catch {
    return false;
  }
};

/**
 * Schema kiểm tra dữ liệu tạo/cập nhật sản phẩm khớp quy tắc 4xx của SVC-2.
 */
export const ProductFormSchema = z.object({
  sku: z
    .string()
    .trim()
    .min(2, { message: 'Mã SKU cần tối thiểu 2 ký tự.' })
    .max(64, { message: 'Mã SKU tối đa 64 ký tự.' })
    .refine((value) => !/^[=+\-@\t\r]/u.test(value), {
      message: 'Mã SKU không được bắt đầu bằng ký tự công thức (=, +, -, @).',
    }),
  name: z
    .string()
    .trim()
    .min(2, { message: 'Tên sản phẩm cần tối thiểu 2 ký tự.' })
    .max(200, { message: 'Tên sản phẩm tối đa 200 ký tự.' }),
  price: z
    .number({ message: 'Giá bán phải là số nguyên dương.' })
    .int({ message: 'Giá bán phải là số nguyên.' })
    .positive({ message: 'Giá bán phải lớn hơn 0.' })
    .max(MAX_PRICE_VND, { message: 'Giá bán vượt quá giới hạn cho phép.' }),
  originalPrice: z
    .number({ message: 'Giá gốc phải là số nguyên dương.' })
    .int({ message: 'Giá gốc phải là số nguyên.' })
    .positive({ message: 'Giá gốc phải lớn hơn 0.' })
    .max(MAX_PRICE_VND, { message: 'Giá gốc vượt quá giới hạn cho phép.' })
    .optional(),
  merchantSource: z.enum(['SHOPEE', 'TIKTOK', 'LAZADA', 'TIKI']),
  affiliateUrl: z
    .string()
    .trim()
    .min(1, { message: 'Đường dẫn Affiliate bắt buộc có.' })
    .refine(isValidHttpsUrl, {
      message: 'Đường dẫn Affiliate bắt buộc dùng giao thức https:// hợp lệ.',
    })
    .refine(isSpecificProductHttpsUrl, {
      message: 'Vui lòng nhập đường dẫn chi tiết sản phẩm (không dùng trang chủ sàn).',
    }),
  thumbnailUrl: z
    .string()
    .trim()
    .max(500, { message: 'Ảnh đại diện tối đa 500 ký tự.' })
    .refine((value) => value.length === 0 || isValidHttpsUrl(value), {
      message: 'Ảnh đại diện bắt buộc dùng giao thức https:// hợp lệ.',
    })
    .optional(),
  customMeaningText: z
    .string()
    .trim()
    .min(1, { message: 'Thông điệp ý nghĩa món quà là trường bắt buộc.' })
    .max(300, { message: 'Thông điệp ý nghĩa tối đa 300 ký tự.' }),
  description: z.string().trim().max(2000).optional(),
  tagSlugs: z.array(z.string()),
  meaningSlugs: z.array(z.string()),
});

/**
 * Schema kiểm tra dữ liệu tạo/sửa Tag phân loại.
 */
export const TagFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: 'Tên Tag cần tối thiểu 2 ký tự.' })
    .max(100, { message: 'Tên Tag tối đa 100 ký tự.' }),
  slug: z.string().trim().max(120).optional(),
  category: z
    .enum(['INTEREST', 'OCCASION', 'RELATIONSHIP', 'RECIPIENT', 'AGE_GROUP'])
    .transform((value) => (value === 'RECIPIENT' ? 'RELATIONSHIP' : value)),
  isActive: z.boolean(),
});

/**
 * Schema kiểm tra dữ liệu tạo/sửa Ý nghĩa món quà.
 */
export const MeaningFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: 'Tên ý nghĩa cần tối thiểu 2 ký tự.' })
    .max(100, { message: 'Tên ý nghĩa tối đa 100 ký tự.' }),
  slug: z.string().trim().max(120).optional(),
  description: z
    .string()
    .trim()
    .min(4, { message: 'Mô tả ý nghĩa cần tối thiểu 4 ký tự.' })
    .max(500, { message: 'Mô tả ý nghĩa tối đa 500 ký tự.' }),
  defaultQuote: z.string().trim().max(300, { message: 'Câu chúc tối đa 300 ký tự.' }).optional(),
  isActive: z.boolean(),
});

/**
 * Schema kiểm tra dữ liệu tạo/sửa Bộ sưu tập Discovery trang chủ.
 */
export const DiscoveryCollectionFormSchema = z.object({
  sectionType: z.string().trim().min(2, { message: 'Loại phân khu không được để trống.' }).max(40),
  title: z
    .string()
    .trim()
    .min(2, { message: 'Tiêu đề bộ sưu tập cần tối thiểu 2 ký tự.' })
    .max(150, { message: 'Tiêu đề tối đa 150 ký tự.' }),
  subtitle: z.string().trim().max(300).optional(),
  sortOrder: z.number().int().min(0).max(10_000),
  isActive: z.boolean(),
});
