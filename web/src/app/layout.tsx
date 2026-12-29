import type { Metadata, Viewport } from 'next';
import { Archivo } from 'next/font/google';
import Link from 'next/link';
import { Suspense } from 'react';
import { Account } from '@/account/Account';
import { Nav } from '@/site/Nav';
import './globals.css';

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font', display: 'swap' });
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : 'http://localhost:3000'),
  title: { default: 'CHRONOS: the trading bot arena that explains every result', template: '%s | CHRONOS' },
  description: 'Build a trading bot, race it against five others, and find out exactly why it won or lost.',
};
export const viewport: Viewport = { themeColor: '#12312A' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body>
        <Nav><Suspense fallback={null}><Account /></Suspense></Nav>
        {children}
        <footer className="foot">This is a simulation with no real money and no real markets. Winning here does not
          mean a bot would make real money. <Link href="/privacy">What we store about you</Link></footer>
      </body>
    </html>
  );
}
