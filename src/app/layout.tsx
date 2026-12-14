import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource/space-grotesk/latin-700.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '../styles.css';

const NAME = 'eBee Agents';

export const metadata: Metadata = {
  applicationName: NAME,
  title: NAME,
  description: 'Sign in to order for your customers, follow their orders and see your commission and payouts.',
  // For agents only, so not something to find in a search.
  robots: { index: false, follow: false },
  manifest: '/manifest.webmanifest',
  icons: { icon: { url: '/favicon.svg', type: 'image/svg+xml' }, apple: '/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: NAME, statusBarStyle: 'default' },
  formatDetection: { telephone: false },
  other: { 'mobile-web-app-capable': 'yes' },
};

export const viewport: Viewport = {
  width: 'device-width', initialScale: 1, viewportFit: 'cover', interactiveWidget: 'resizes-content', themeColor: '#ffffff',
};

// Runs before the first paint: the browser's offer to install is kept for when the app is ready to use it.
const EARLY = `addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.installOffer=e})`;

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head><script dangerouslySetInnerHTML={{ __html: EARLY }} /></head>
      <body><div id="root">{children}</div></body>
    </html>
  );
}
