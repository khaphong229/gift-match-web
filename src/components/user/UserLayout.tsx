import { AuthGuard } from '@/components/auth/AuthGuard';
import { GlobalToastListener } from '@/components/ui';
import { GiftSwipeFloatingTracker } from '@/features/wallet/components/earn-media/GiftSwipeFloatingTracker';
import { UserBottomNav } from './UserBottomNav';
import { UserFooter } from './UserFooter';
import { UserHeader } from './UserHeader';
import type { UserNavSection } from './userNav';
import { UserPageContainer } from './UserPageContainer';

/**
 * Standard user layout component wrapping AuthGuard, UserHeader, standardized page container,
 * optional UserFooter, and UserBottomNav.
 *
 * @param props - Component layout configuration.
 * @returns Master Client User layout tree.
 */
export const UserLayout = (props: {
  children: React.ReactNode;
  activeNav?: UserNavSection;
  coinBalance?: number;
  className?: string;
  containerClassName?: string;
  contained?: boolean;
  showFooter?: boolean;
}) => {
  const showFooter = props.showFooter ?? false;
  const contained = props.contained ?? true;

  return (
    <AuthGuard>
      <GlobalToastListener />
      <div className="flex min-h-screen flex-col bg-gm-canvas font-sans text-gm-ink antialiased selection:bg-gm-primary-soft selection:text-gm-ink">
        {/* 1. Header (Authenticated / Guest) */}
        <UserHeader activeNav={props.activeNav} coinBalance={props.coinBalance} />

        {/* 2. Main Page Content */}
        <main className={`flex-1 pb-24 lg:pb-12 ${props.className ?? ''}`}>
          {contained ? (
            <UserPageContainer className={props.containerClassName}>
              {props.children}
            </UserPageContainer>
          ) : (
            props.children
          )}
        </main>

        {/* 3. Footer */}
        {showFooter && <UserFooter />}

        {/* 4. Mobile Bottom Navigation */}
        <UserBottomNav activeNav={props.activeNav} />

        {/* 5. Floating Gift Swipe Earn Tracker (when browsing product detail from swipe) */}
        <GiftSwipeFloatingTracker />
      </div>
    </AuthGuard>
  );
};
