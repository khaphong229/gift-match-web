/**
 * Kiểu dữ liệu chuẩn cho tính năng Quản lý Người dùng (Admin User CRUD) qua API Gateway (/api/v1/users).
 */

export type ApiResponse<T> = {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
};

export type UserRoleId = 1 | 2;

export type UserStatusId = 1 | 2;

type UserPhotoRef = {
  id: string;
  path: string;
};

type UserRoleRef = {
  id: UserRoleId;
  name?: string;
};

type UserStatusRef = {
  id: UserStatusId;
  name?: string;
};

export type UserItem = {
  id: number;
  email: string | null;
  provider: string;
  socialId?: string | null;
  firstName: string | null;
  lastName: string | null;
  fullName: string | null;
  avatarUrl?: string | null;
  photo?: UserPhotoRef | null;
  role?: UserRoleRef | null;
  status?: UserStatusRef | null;
  phone?: string | null;
  birthDate?: string | null;
  gender?: string | null;
  isOnboarded: boolean;
  subscriptionTier: string;
  maxRecipientsQuota: number;
  referredByCode?: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
};

export type UserListResponseData = {
  data: UserItem[];
  hasNextPage: boolean;
  /** Thông tin phân trang, có khi backend trả kèm tổng số. */
  pagination?: UserListPagination;
};

export type UserListPagination = {
  currentPage: number;
  limit: number;
  totalItems: number;
  totalPages: number;
};

export type UserRoleFilterValue = 'ALL' | UserRoleId;

export type UserSortOrder = 'DESC' | 'ASC';

export type GetUsersQueryParams = {
  page?: number;
  limit?: number;
  roleId?: UserRoleId;
  sortOrder?: UserSortOrder;
};

export type CreateUserPayload = {
  email: string;
  password: string;
  role: { id: UserRoleId };
  status: { id: UserStatusId };
  fullName?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  birthDate?: string;
  gender?: string;
  avatarUrl?: string;
  photo?: { id: string };
};

export type UpdateUserPayload = {
  email?: string;
  password?: string;
  role?: { id: UserRoleId };
  status?: { id: UserStatusId };
  fullName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  birthDate?: string | null;
  gender?: string | null;
  avatarUrl?: string | null;
  photo?: { id: string } | null;
};

export type AdminUserApiError = {
  status: number;
  message: string;
  fieldErrors: Record<string, string>;
};
