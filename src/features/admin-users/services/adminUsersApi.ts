/**
 * Dịch vụ API CRUD Quản lý Người dùng qua API Gateway (`/api/v1/users`).
 */

import { ApiError, axiosClient } from '@/libs/AxiosClient';
import type {
  AdminUserApiError,
  ApiResponse,
  CreateUserPayload,
  GetUsersQueryParams,
  UpdateUserPayload,
  UserItem,
  UserListResponseData,
} from '../types';

const BACKEND_ERROR_MESSAGE_MAP: Record<string, string> = {
  emailAlreadyExists: 'Email đã tồn tại',
  emailNotExists: 'Email không tồn tại',
  incorrectLength: 'Độ dài giá trị không hợp lệ',
  roleNotExists: 'Vai trò không tồn tại',
  statusNotExists: 'Trạng thái không tồn tại',
  imageNotExists: 'Ảnh đại diện không tồn tại',
  invalidAvatarUrl: 'URL ảnh đại diện không hợp lệ',
};

const FIELD_ALIAS_MAP: Record<string, string> = {
  role: 'roleId',
  status: 'statusId',
  photo: 'photoId',
  avatarUrl: 'photoId',
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isUserItem = (value: unknown): value is UserItem =>
  isRecord(value) && typeof value.id === 'number';

const translateBackendMessage = (raw: string): string => BACKEND_ERROR_MESSAGE_MAP[raw] ?? raw;

const unwrapListResponse = (
  payload: ApiResponse<UserListResponseData> | UserListResponseData,
): UserListResponseData => {
  if (isRecord(payload)) {
    if ('success' in payload && isRecord(payload.data) && Array.isArray(payload.data.data)) {
      return {
        data: payload.data.data.filter(isUserItem),
        hasNextPage: payload.data.hasNextPage,
        ...(payload.data.pagination ? { pagination: payload.data.pagination } : {}),
      };
    }

    if ('hasNextPage' in payload && Array.isArray(payload.data)) {
      return {
        data: payload.data.filter(isUserItem),
        hasNextPage: payload.hasNextPage,
        ...(payload.pagination ? { pagination: payload.pagination } : {}),
      };
    }
  }

  return {
    data: [],
    hasNextPage: false,
  };
};

const unwrapSingleUserResponse = (payload: ApiResponse<UserItem> | UserItem): UserItem => {
  if (isRecord(payload) && 'success' in payload && isUserItem(payload.data)) {
    return payload.data;
  }
  if (isUserItem(payload)) {
    return payload;
  }
  throw new ApiError('Phản hồi dữ liệu người dùng không hợp lệ.', { status: 500 });
};

const extractFieldErrors = (details: unknown): Record<string, string> => {
  if (!isRecord(details) || !isRecord(details.errors)) {
    return {};
  }

  const parsed: Record<string, string> = {};
  for (const [rawField, rawValue] of Object.entries(details.errors)) {
    if (typeof rawValue === 'string' && rawValue.trim().length > 0) {
      const targetField = FIELD_ALIAS_MAP[rawField] ?? rawField;
      parsed[targetField] = translateBackendMessage(rawValue.trim());
    }
  }
  return parsed;
};

/**
 * Chuẩn hoá lỗi API (`400`, `401`, `403`, `422`, ...) thành thông điệp tổng quát và lỗi từng ô input.
 *
 * @param error - Lỗi bắt được từ `axiosClient`.
 * @param fallbackMessage - Thông điệp mặc định khi backend không trả chi tiết.
 * @returns Đối tượng lỗi gồm HTTP status, message và `fieldErrors`.
 */
export const parseAdminUserApiError = (
  error: unknown,
  fallbackMessage = 'Không thể xử lý yêu cầu người dùng.',
): AdminUserApiError => {
  if (error instanceof ApiError) {
    const fieldErrors = extractFieldErrors(error.details);
    let message = translateBackendMessage(error.message);

    if (error.status === 401) {
      message = 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn (401).';
    } else if (error.status === 403) {
      message = 'Tài khoản không có quyền Quản trị viên (403).';
    } else if (Object.keys(fieldErrors).length > 0 && message === error.message) {
      const [firstFieldMsg] = Object.values(fieldErrors);
      if (firstFieldMsg) {
        message = firstFieldMsg;
      }
    }

    return {
      status: error.status,
      message,
      fieldErrors,
    };
  }

  if (isRecord(error) && isRecord(error.response)) {
    const status = typeof error.response.status === 'number' ? error.response.status : 500;
    const responseData = error.response.data;
    const fieldErrors = extractFieldErrors(responseData);
    const rawMsg =
      isRecord(responseData) && typeof responseData.message === 'string'
        ? responseData.message
        : fallbackMessage;

    return {
      status,
      message: translateBackendMessage(rawMsg),
      fieldErrors,
    };
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return {
      status: 500,
      message: error.message,
      fieldErrors: {},
    };
  }

  return {
    status: 500,
    message: fallbackMessage,
    fieldErrors: {},
  };
};

export const adminUsersApi = {
  /**
   * (1) Lấy danh sách User có phân trang, lọc theo role (`filters`) và sắp xếp (`sort`).
   *
   * @param params - Tham số phân trang (`page`, `limit`), lọc vai trò (`roleId`) và thứ tự sắp xếp.
   * @returns Danh sách `UserItem[]` và cờ `hasNextPage`.
   */
  async getUsers(params: GetUsersQueryParams = {}): Promise<UserListResponseData> {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(50, Math.max(1, params.limit ?? 10));
    const sortOrder = params.sortOrder ?? 'DESC';

    const queryParams: Record<string, string | number> = {
      page,
      limit,
      sort: JSON.stringify([{ orderBy: 'createdAt', order: sortOrder }]),
    };

    if (params.roleId === 1 || params.roleId === 2) {
      queryParams.filters = JSON.stringify({ roles: [{ id: params.roleId }] });
    }

    const response = await axiosClient.get<
      ApiResponse<UserListResponseData> | UserListResponseData
    >('/users', {
      params: queryParams,
    });

    return unwrapListResponse(response.data);
  },

  /**
   * (2) Xem chi tiết 1 User theo ID (`GET /api/v1/users/:id`).
   *
   * @param id - Mã định danh User.
   * @returns Thông tin chi tiết `UserItem`.
   */
  async getUserById(id: number): Promise<UserItem> {
    const response = await axiosClient.get<ApiResponse<UserItem> | UserItem>(`/users/${id}`);
    return unwrapSingleUserResponse(response.data);
  },

  /**
   * (3) Tạo User mới (`POST /api/v1/users`).
   *
   * @param payload - Dữ liệu tạo tài khoản mới.
   * @returns `UserItem` vừa được tạo (HTTP 201).
   */
  async createUser(payload: CreateUserPayload): Promise<UserItem> {
    const response = await axiosClient.post<ApiResponse<UserItem> | UserItem>('/users', payload);
    return unwrapSingleUserResponse(response.data);
  },

  /**
   * (4) Cập nhật User theo ID (`PATCH /api/v1/users/:id`).
   *
   * @param id - Mã định danh User cần cập nhật.
   * @param payload - Các trường thay đổi (tất cả đều tuỳ chọn).
   * @returns `UserItem` sau khi cập nhật (HTTP 200).
   */
  async updateUser(id: number, payload: UpdateUserPayload): Promise<UserItem> {
    const response = await axiosClient.patch<ApiResponse<UserItem> | UserItem>(
      `/users/${id}`,
      payload,
    );
    return unwrapSingleUserResponse(response.data);
  },

  /**
   * (5) Xoá vĩnh viễn User theo ID (`DELETE /api/v1/users/:id` -> HTTP 204).
   *
   * @param id - Mã định danh User cần xoá.
   */
  async deleteUser(id: number): Promise<void> {
    await axiosClient.delete(`/users/${id}`);
  },
};
