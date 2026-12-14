import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource/space-grotesk/latin-700.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '../styles.css';
import { HOME_DESCRIPTION, SITE_NAME, SITE_URL } from '../lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: HOME_DESCRIPTION,
  manifest: '/manifest.webmanifest',
  icons: { icon: { url: '/favicon.svg', type: 'image/svg+xml' }, apple: '/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'eBee.lk', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
  other: { 'mobile-web-app-capable': 'yes' },
};

export const viewport: Viewport = {
  width: 'device-width', initialScale: 1, viewportFit: 'cover', interactiveWidget: 'resizes-content', themeColor: '#ffffff',
};

// Runs before the first paint: an agent is not shown the public shop while their own screens load,
// and the browser's offer to install is kept for when the app is ready to use it.
const EARLY = `try{if(localStorage.getItem('ebee-agent')||localStorage.getItem('ebee-agent-phone'))document.documentElement.classList.add('agent')}catch(e){}
addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.installOffer=e})`;

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: EARLY }} /></head>
      <body><div id="root">{children}</div></body>
    </html>
  );
}
