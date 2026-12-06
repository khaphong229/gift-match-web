/**
 * Cấu hình menu điều hướng chính của trang người dùng, dùng chung cho header và drawer mobile.
 */

export type UserNavSection =
  | 'gift'
  | 'discover'
  | 'products'
  | 'recipients'
  | 'calendar'
  | 'wishlist'
  | 'coin';

export type UserNavItem = {
  id: UserNavSection;
  label: string;
  href: string;
};

export const USER_NAV_ITEMS: UserNavItem[] = [
  { id: 'gift', label: 'Gợi ý quà', href: '/goi-y-qua' },
  { id: 'products', label: 'Kho quà', href: '/products' },
  { id: 'recipients', label: 'Người nhận', href: '/nguoi-nhan' },
  { id: 'calendar', label: 'Lịch', href: '/lich' },
  { id: 'wishlist', label: 'Ước muốn', href: '/danh-sach-uoc' },
  { id: 'coin', label: 'Ví xu', href: '/vi-xu' },
];

/** Các đường dẫn khác cùng thuộc một mục menu */
const NAV_ALIASES: Partial<Record<UserNavSection, string[]>> = {
  products: ['/kho-qua'],
  calendar: ['/calendar'],
};

/**
 * Kiểm tra mục menu có đang được chọn không: ưu tiên `activeNav` của trang, không có thì so theo đường dẫn.
 *
 * @param options - Mục menu, đường dẫn hiện tại và mục được trang chỉ định.
 * @param options.item - Mục menu cần kiểm tra.
 * @param options.pathname - Đường dẫn hiện tại.
 * @param options.activeNav - Mục menu trang chỉ định, nếu có.
 * @returns `true` khi mục đang được chọn.
 */
export const isUserNavItemActive = (options: {
  item: UserNavItem;
  pathname: string;
  activeNav?: UserNavSection;
}) => {
  if (options.activeNav) {
    return options.activeNav === options.item.id;
  }
  const paths = [options.item.href, ...(NAV_ALIASES[options.item.id] ?? [])];
  return paths.some((path) => options.pathname.startsWith(path));
};
