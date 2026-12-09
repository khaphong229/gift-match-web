import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro, Lora } from 'next/font/google';
import Script from 'next/script';
import { ToastViewport } from '@/components/ui/Toast';
import { Env } from '@/libs/Env';
import { StoreProvider } from '@/stores/StoreProvider';
import { getBaseUrl } from '@/utils/Helpers';
import { BASE_OPEN_GRAPH, DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_NAME } from '@/utils/Seo';
import '@/styles/global.css';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-be-vietnam-pro',
  display: 'swap',
});

const lora = Lora({
  subsets: ['latin', 'vietnamese'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-lora',
  display: 'swap',
});

const EXTENSION_ATTR_CLEANUP_SCRIPT = `
(() => {
  const attrs = ['bis_skin_checked', 'bis_register'];
  const cleanNode = (node) => {
    if (!(node instanceof Element)) return;
    for (const attr of attrs) {
      if (node.hasAttribute(attr)) node.removeAttribute(attr);
    }
    const descendants = node.querySelectorAll('[bis_skin_checked],[bis_register]');
    for (const el of descendants) {
      for (const attr of attrs) {
        if (el.hasAttribute(attr)) el.removeAttribute(attr);
      }
    }
  };
  cleanNode(document.documentElement);
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'attributes') {
        cleanNode(mutation.target);
      } else {
        for (const added of mutation.addedNodes) {
          cleanNode(added);
        }
      }
    }
  });
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: attrs,
  });
  const scheduleDisconnect = () => {
    setTimeout(() => observer.disconnect(), 4000);
  };
  if (document.readyState === 'complete') {
    scheduleDisconnect();
  } else {
    window.addEventListener('load', scheduleDisconnect, { once: true });
  }
})();
`;

export const metadata: Metadata = {
  metadataBase: new URL(getBaseUrl()),
  title: {
    default: DEFAULT_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  openGraph: {
    ...BASE_OPEN_GRAPH,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
  },
  icons: [
    {
      rel: 'apple-touch-icon',
      url: '/apple-touch-icon.png',
    },
    {
      rel: 'icon',
      type: 'image/png',
      sizes: '32x32',
      url: '/favicon-32x32.png',
    },
    {
      rel: 'icon',
      type: 'image/png',
      sizes: '16x16',
      url: '/favicon-16x16.png',
    },
    {
      rel: 'icon',
      url: '/favicon.ico',
    },
  ],
  verification: {
    google: 'jrkriDIbg98CDP2am9WTOj2HLdKM3jQi-wlWHV_zsGw',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout(props: { children: React.ReactNode }) {
  return (
    <html
      lang="vi"
      className={`${beVietnamPro.variable} ${lora.variable}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>
        {Env.NODE_ENV === 'development' && (
          <Script id="strip-extension-attrs" strategy="beforeInteractive">
            {EXTENSION_ATTR_CLEANUP_SCRIPT}
          </Script>
        )}
        <StoreProvider>
          {props.children}
          <ToastViewport />
        </StoreProvider>
      </body>
    </html>
  );
}
