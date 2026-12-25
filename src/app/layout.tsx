import type { Metadata, Viewport } from 'next';
import { Prompt, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const promptFont = Prompt({
  variable: '--font-prompt',
  subsets: ['thai', 'latin'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
});

const jakartaFont = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#7C2D12',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: 'NoodlePOS | ร้านก๋วยเตี๋ยวเรือบ้านโบราณ',
  description: 'ระบบจัดการร้านก๋วยเตี๋ยวเรือ สั่งอาหารผ่านมือถือ จอครัว และเช็คบิล PromptPay',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    title: 'NoodlePOS',
    statusBarStyle: 'default',
  },
  icons: {
    icon: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th" className={`${promptFont.variable} ${jakartaFont.variable}`}>
      <body className="font-prompt bg-[#FAF8F5] text-[#292524] min-h-screen antialiased selection:bg-[#EA580C] selection:text-white">
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `if ('serviceWorker' in navigator) { window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); }); }`,
          }}
        />
      </body>
    </html>
  );
}
