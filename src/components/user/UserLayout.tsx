import type { ReactNode } from 'react';
import { UserBottomNav } from './UserBottomNav';
import { UserFooter } from './UserFooter';
import { UserHeader } from './UserHeader';
import type { UserNavSection } from './UserHeader';

// Standard user layout component wrapping UserHeader, page contents, UserFooter, and UserBottomNav. / export const
export const UserLayout = (props: {
  children: ReactNode;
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
      <UserHeader
        activeNav={props.activeNav}
        coinBalance={props.coinBalance}
        userInitials={props.userInitials}
        hasUnreadNotification={props.hasUnreadNotification}
      />

      <main className={`flex-1 pb-20 lg:pb-12 ${props.className ?? ''}`}>{props.children}</main>

      {showFooter && <UserFooter />}

      <UserBottomNav activeNav={props.activeNav} />
    </div>
  );
};
