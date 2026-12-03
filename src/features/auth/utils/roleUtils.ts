import type { AuthUser } from '../types';

/**
 * Kiểm tra xem người dùng hiện tại có vai trò Quản trị viên (Admin) hay không.
 * Hỗ trợ cả trường hợp role là string ("admin", "ADMIN") hoặc object ({ id: 1, name: "admin" }).
 *
 * @param user - Thông tin người dùng hiện tại.
 * @returns true nếu người dùng có quyền Quản trị viên.
 */
export const isAdminUser = (user?: Pick<AuthUser, 'role'> | null): boolean => {
  if (!user) {
    return false;
  }
  const { role } = user;
  if (!role) {
    return false;
  }
  if (typeof role === 'string') {
    return role.toLowerCase() === 'admin';
  }
  if (typeof role === 'object') {
    if (role.id === 1) {
      return true;
    }
    if (typeof role.name === 'string' && role.name.toLowerCase() === 'admin') {
      return true;
    }
  }
  return false;
};
