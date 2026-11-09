import { DevAuthSwitcher } from '@/features/auth/components';
import { UserBottomNav } from './UserBottomNav';
import { UserFooter } from './UserFooter';
import { UserHeader } from './UserHeader';
import type { UserNavSection } from './UserHeader';

/**
 * Standard user layout component wrapping UserHeader, page contents,
 * UserFooter, UserBottomNav, and the developer mock auth simulator widget.
 *
 * @param props - Component layout configuration.
 * @returns Master Client User layout tree.
 */
export const UserLayout = (props: {
  children: React.ReactNode;
  activeNav?: UserNavSection;
  coinBalance?: number;
  userInitials?: string;
  hasUnreadNotification?: boolean;
  className?: string;
  showFooter?: boolean;
}) => {
  const showFooter = props.showFooter ?? true;

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F5F0] font-sans text-[#1C1F26] antialiased selection:bg-[#CFE8D8] selection:text-[#1C1F26]">
      {/* 1. Header (Authenticated with mock state / Guest) */}
      <UserHeader
        activeNav={props.activeNav}
        coinBalance={props.coinBalance}
        userInitials={props.userInitials}
        hasUnreadNotification={props.hasUnreadNotification}
      />

      {/* 2. Main Page Content */}
      <main className={`flex-1 pb-20 lg:pb-12 ${props.className ?? ''}`}>{props.children}</main>

      {/* 3. Footer */}
      {showFooter && <UserFooter />}

      {/* 4. Mobile Bottom Navigation */}
      <UserBottomNav activeNav={props.activeNav} />

      {/* 5. Developer Floating Auth Simulator Widget */}
      <DevAuthSwitcher />
    </div>
  );
};
