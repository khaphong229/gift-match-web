import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Sponsors } from '@/components/Sponsors';
import { formatCurrencyVnd, GiftMatchLimits, GiftMatchModules } from '@/utils/GiftMatchConfig';

type IndexPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata(props: IndexPageProps): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({
    locale,
    namespace: 'Index',
  });

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

export default async function IndexPage(props: IndexPageProps) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const t = await getTranslations({
    locale,
    namespace: 'Index',
  });

  return (
    <>
      <p>
        {`Follow `}
        <a
          className="text-gm-primary hover:border-b-2 hover:border-gm-primary"
          href="https://twitter.com/ixartz"
          target="_blank"
          rel="noreferrer noopener"
        >
          @Ixartz on Twitter
        </a>
        {` for updates and more information about the boilerplate.`}
      </p>
      <h2 className="mt-5 text-2xl font-bold">
        Boilerplate Code for Your Next.js Project with Tailwind CSS
      </h2>
      <p className="text-base">
        Next.js Boilerplate is a developer-friendly starter code for Next.js projects, built with
        Tailwind CSS and TypeScript. {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role */}
        <span role="img" aria-label={t('zap_emoji_label')}>
          ⚡️
        </span>{' '}
        Designed with developer experience in mind, it includes:
      </p>
      <ul className="mt-3 text-base">
        <li>🚀 Next.js with App Router support</li>
        <li>🔥 TypeScript for type checking</li>
        <li>💎 Tailwind CSS integration</li>
        <li>
          🔒 Authentication with{' '}
          <a
            className="font-bold text-gm-primary hover:border-b-2 hover:border-gm-primary"
            href="https://clerk.com?utm_source=github&amp;utm_medium=sponsorship&amp;utm_campaign=nextjs-boilerplate"
          >
            Clerk
          </a>{' '}
          (includes passwordless, social, and multi-factor auth)
        </li>
        <li>📦 ORM with DrizzleORM (PostgreSQL, SQLite, MySQL support)</li>
        <li>
          💽 Dev database with PGlite and production with{' '}
          <a
            className="font-bold text-gm-primary hover:border-b-2 hover:border-gm-primary"
            href="https://get.neon.com/BMFYNtx"
          >
            Neon
          </a>
        </li>
        <li>
          🌐 Multi-language support (i18n) with next-intl and{' '}
          <a
            className="font-bold text-gm-primary hover:border-b-2 hover:border-gm-primary"
            href="https://l.crowdin.com/next-js"
          >
            Crowdin
          </a>
        </li>
        <li>🔴 Form handling (React Hook Form) and validation (Zod)</li>
        <li>📏 Linting and formatting (ESLint, Prettier)</li>
        <li>🦊 Git hooks and commit linting (Husky, Commitlint)</li>
        <li>🦺 Testing suite (Vitest, React Testing Library, Playwright)</li>
        <li>🎉 Storybook for UI development</li>
        <li>
          🐰 AI-powered code reviews with{' '}
          <a
            className="font-bold text-gm-primary hover:border-b-2 hover:border-gm-primary"
            href="https://www.coderabbit.ai?utm_source=next_js_starter&utm_medium=github&utm_campaign=next_js_starter_oss_2025"
          >
            CodeRabbit
          </a>
        </li>
        <li>
          🚨 Error monitoring (
          <a
            className="font-bold text-gm-primary hover:border-b-2 hover:border-gm-primary"
            href="https://sentry.io/for/nextjs/?utm_source=github&amp;utm_medium=paid-community&amp;utm_campaign=general-fy25q1-nextjs&amp;utm_content=github-banner-nextjsboilerplate-logo"
          >
            Sentry
          </a>
          ) and logging (LogTape, an alternative to Pino.js)
        </li>
        <li>🖥️ Monitoring as Code (Checkly)</li>
        <li>
          🔐 Security and bot protection (
          <a
            className="font-bold text-gm-primary hover:border-b-2 hover:border-gm-primary"
            href="https://launch.arcjet.com/Q6eLbRE"
          >
            Arcjet
          </a>
          )
        </li>
        <li>🤖 SEO optimization (metadata, JSON-LD, Open Graph tags)</li>
        <li>⚙️ Development tools (VSCode config, bundler analyzer, changelog generation)</li>
      </ul>

      <section className="mt-8 rounded-2xl border border-gm-outline bg-gm-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold text-gm-ink">{t('modules_section_title')}</h2>
          <span className="rounded-full bg-gm-primary-soft px-3 py-1 text-xs font-medium text-gm-primary-ink">
            {`${GiftMatchLimits.maxRecipientsPerUser} recipients · ${formatCurrencyVnd(409_000)}`}
          </span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {GiftMatchModules.map((moduleItem) => (
            <div
              key={moduleItem.code}
              className="rounded-xl border border-gm-outline bg-gm-canvas p-3 text-sm"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-gm-primary">{moduleItem.code}</span>
                <span className="rounded bg-gm-surface px-1.5 py-0.5 text-xs text-gm-ink-secondary">
                  {moduleItem.sprint}
                </span>
              </div>
              <div className="mt-1 text-xs text-gm-ink-secondary">
                {`${moduleItem.pillar} · ${moduleItem.priority}`}
              </div>
            </div>
          ))}
        </div>
      </section>

      <p className="text-base">
        Our sponsors&apos; exceptional support has made this project possible. Their services
        integrate seamlessly with the boilerplate, and we recommend trying them out.
      </p>
      <h2 className="mt-5 text-2xl font-bold">{t('sponsors_title')}</h2>
      <Sponsors />
    </>
  );
}
