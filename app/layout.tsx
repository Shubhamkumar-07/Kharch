import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/bricolage-grotesque';
import './globals.css';
import { Pwa } from '@/components/pwa';

export const metadata: Metadata = {
  title: { default: 'Kharch — Personal expense tracker', template: '%s | Kharch' },
  description: 'Track your everyday spending, across all your bank accounts.',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'Kharch', statusBarStyle: 'default' },
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: '#F6F4EF', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en-IN"><body>{children}<Pwa /></body></html>;
}
