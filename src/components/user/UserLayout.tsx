import { AuthGuard } from '@/components/auth/AuthGuard';
import { GlobalToastListener } from '@/components/ui';
import { UserBottomNav } from './UserBottomNav';
import { UserFooter } from './UserFooter';
import { UserHeader } from './UserHeader';
import type { UserNavSection } from './UserHeader';

/**
 * Standard user layout component wrapping AuthGuard, UserHeader, page contents,
 * UserFooter, and UserBottomNav.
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
    <AuthGuard>
      <GlobalToastListener />
      <div className="flex min-h-screen flex-col bg-[#FCF9F2] font-sans text-[#23272D] antialiased selection:bg-[#FDE8E1] selection:text-[#23272D]">
        {/* 1. Header (Authenticated / Guest) */}
        <UserHeader
          activeNav={props.activeNav}
          coinBalance={props.coinBalance}
          userInitials={props.userInitials}
          hasUnreadNotification={props.hasUnreadNotification}
        />

        {/* 2. Main Page Content */}
        <main
          className={`flex-1 ${showFooter ? 'pb-24 lg:pb-12' : 'pb-24 lg:pb-8'} ${props.className ?? ''}`}
        >
          {props.children}
        </main>

        {/* 3. Footer */}
        {showFooter && <UserFooter />}

        {/* 4. Mobile Bottom Navigation */}
        <UserBottomNav activeNav={props.activeNav} />
      </div>
    </AuthGuard>
  );
};
