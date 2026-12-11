import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import './globals.css';

export const metadata = {
  title: 'فلاش — لوحة التحكم',
  description: 'لوحة تحكم منصة فلاش',
  robots: { index: false, follow: false },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

// Next needs to know the project root so the Cairo font can be resolved from
// the public folder in both the Node and the Workers build.
const projectRoot = dirname(fileURLToPath(import.meta.url));

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" data-root={projectRoot}>
      <head>
        <meta name="panel-build" content="mobile-1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
      </head>
      <body>{children}</body>
    </html>
  );
}
