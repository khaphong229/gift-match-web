/**
 * Định nghĩa cấu trúc phản hồi chuẩn hóa (Standard Response Contract) từ Backend API Gateway.
 */

/**
 * Metadata thông tin phân trang chuẩn cho danh sách
 */
export type PaginationMeta = {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
};

/**
 * Dạng dữ liệu trả về cho danh sách có phân trang
 */
export type PaginatedResult<T> = {
  items: T[];
  meta: PaginationMeta;
};

/**
 * Cấu trúc Response trả về từ Backend khi THÀNH CÔNG (HTTP 2xx)
 */
export type ApiSuccessResponse<T> = {
  success: true;
  statusCode: number;
  message: string;
  data: T;
  meta?: PaginationMeta;
};

/**
 * Chi tiết lỗi chuẩn hóa từ Backend
 */
export type ApiErrorDetail = {
  errorCode: string;
  message: string;
  details?: Record<string, unknown> | string[];
};

/**
 * Cấu trúc Response trả về từ Backend khi THẤT BẠI (HTTP 4xx, 5xx)
 */
export type ApiErrorResponse = {
  success: false;
  statusCode: number;
  error: ApiErrorDetail;
  path: string;
};

/**
 * Response tổng quát từ API
 */
export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;
