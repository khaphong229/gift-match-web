import { AppConfig } from '@/utils/AppConfig';

export const BaseTemplate = (props: {
  leftNav: React.ReactNode;
  rightNav?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <div className="min-h-screen w-full bg-gm-canvas px-1 text-gm-ink antialiased">
    <div className="mx-auto max-w-4xl">
      <header className="border-b border-gm-outline">
        <div className="pt-16 pb-8">
          <h1 className="text-3xl font-bold text-gm-ink">{AppConfig.name}</h1>
          <h2 className="text-xl text-gm-ink-secondary">
            Nền tảng gợi ý quà tặng có ý nghĩa cùng trợ lý GiGi
          </h2>
        </div>

        <div className="flex justify-between pb-3">
          <nav aria-label="Điều hướng chính">
            <ul className="flex flex-wrap gap-x-5 text-xl">{props.leftNav}</ul>
          </nav>

          <nav>
            <ul className="flex flex-wrap gap-x-5 text-xl">{props.rightNav}</ul>
          </nav>
        </div>
      </header>

      <main>{props.children}</main>

      <footer className="border-t border-gm-outline py-8 text-center text-sm text-gm-ink-secondary">
        {`© ${new Date().getFullYear()} ${AppConfig.name}. Phát triển cùng `}
        <a
          href="https://nextjs-boilerplate.com"
          className="text-gm-primary hover:border-b-2 hover:border-gm-primary"
        >
          Next.js Boilerplate
        </a>
        .
      </footer>
    </div>
  </div>
);
