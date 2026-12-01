import { getTranslations } from 'next-intl/server';
import { AppConfig } from '@/utils/AppConfig';
import { Sponsors } from './Sponsors';

export const Hello = async () => {
  const t = await getTranslations('Dashboard');

  return (
    <>
      <p>
        {`👋 `}
        {t('hello_message', {
          email: AppConfig.name,
        })}
      </p>
      <p>
        {t.rich('alternative_message', {
          url: () => (
            <a
              className="text-[#EF6B5B] hover:border-b-2 hover:border-[#EF6B5B]"
              href="https://nextjs-boilerplate.com/pro-saas-starter-kit"
            >
              Next.js Boilerplate Pro
            </a>
          ),
        })}
      </p>
      <p>
        {t.rich('max_message', {
          url: () => (
            <a
              className="text-[#EF6B5B] hover:border-b-2 hover:border-[#EF6B5B]"
              href="https://nextjs-boilerplate.com/nextjs-saas-starter-kit"
            >
              Next.js Boilerplate Plus
            </a>
          ),
        })}
      </p>
      <Sponsors />
    </>
  );
};
