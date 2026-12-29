'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';

const PAGES = [['/', 'Arena'], ['/league', 'League'], ['/traps', 'Traps'], ['/learn', 'Learn'], ['/crash', 'Crash it'], ['/how', 'How it works']] as const;
function Links() {
  const path = usePathname();
  return <List path={path.startsWith('/r/') ? '/' : path.startsWith('/learn/') ? '/learn' : path} />;
}
const List = ({ path }: { path: string }) => (
  <ul>{PAGES.map(([to, name]) => (
    <li key={to}><Link href={to} aria-current={path === to ? 'page' : undefined}>{name}</Link></li>))}</ul>
);
export function Nav({ children }: { children?: React.ReactNode }) {
  return (
    <nav className="nav" aria-label="Main">
      <Link className="mark" href="/">CHRONOS</Link>
      <Suspense fallback={<List path="" />}><Links /></Suspense>
      {children}
    </nav>
  );
}
