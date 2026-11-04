import { getTranslations, setRequestLocale } from 'next-intl/server';
import {
  ArrowLeftIcon,
  CoinIcon,
  GiftIcon,
  GigiMark,
  SearchIcon,
  SettingsIcon,
  SparkleIcon,
  UsersIcon,
} from '@/components/icons';
import { Link } from '@/libs/I18nNavigation';

export default async function AdminLayout(props: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await props.params;
  setRequestLocale(locale);

  const t = await getTranslations({
    locale,
    namespace: 'AdminLayout',
  });

  const navItems = [
    { label: t('nav_dashboard'), href: '/admin', icon: SparkleIcon },
    { label: t('nav_products'), href: '/admin/products', icon: GiftIcon },
    { label: t('nav_users'), href: '/admin/users', icon: UsersIcon },
    { label: t('nav_campaigns'), href: '/admin/campaigns', icon: CoinIcon },
    { label: t('nav_settings'), href: '/admin/settings', icon: SettingsIcon },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F2EB] text-[#1C1F26] antialiased lg:flex-row">
      {/* Admin Sidebar */}
      <aside className="flex w-full shrink-0 flex-col justify-between border-r border-[#2A2E39] bg-[#13161C] p-4 text-white lg:w-64 lg:p-6">
        <div>
          {/* Brand Logo */}
          <div className="flex items-center gap-3 border-b border-[#2A2E39] pb-6">
            <GigiMark size={36} />
            <div className="flex flex-col">
              <span className="text-base font-extrabold tracking-tight text-white">GiftMatch</span>
              <span className="text-[10px] font-bold tracking-widest text-[#F2B544] uppercase">
                Administration
              </span>
            </div>
          </div>

          {/* Navigation Items */}
          <nav aria-label="Admin Navigation" className="mt-6 flex flex-col gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#A6ABB8] transition-colors hover:bg-[#202530] hover:text-white"
                >
                  <Icon size={18} strokeWidth={2} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom link: Return to client */}
        <div className="mt-6 border-t border-[#2A2E39] pt-6 lg:mt-0">
          <Link
            href="/"
            className="flex items-center gap-2 py-2 text-xs font-semibold text-[#A6ABB8] transition-colors hover:text-[#0E7C6B]"
          >
            <ArrowLeftIcon size={16} />
            <span>{t('back_to_client')}</span>
          </Link>
        </div>
      </aside>

      {/* Main Admin Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Admin Topbar */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-[#DAD6CE] bg-white px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold tracking-wider text-[#5B6170] uppercase">
              Bảng điều khiển
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden h-9 items-center gap-2 rounded-full border border-[#DAD6CE] bg-[#F7F5F0] px-3 text-xs text-[#5B6170] sm:flex">
              <SearchIcon size={14} />
              <span>Tìm kiếm nhanh dữ liệu...</span>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0E7C6B] text-xs font-bold text-white">
              AD
            </div>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-8">{props.children}</main>
      </div>
    </div>
  );
}
