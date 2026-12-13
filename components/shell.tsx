'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, ChevronUp, LayoutGrid, Plus, ReceiptText, Settings2, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import { Brand } from './ui';
import { useTracker } from './tracker-provider';
import type { Profile } from '@/lib/model';

const nav = [
  { href: '/', label: 'Overview', icon: LayoutGrid },
  { href: '/transactions', label: 'Transactions', icon: ReceiptText },
  { href: '/settings', label: 'Settings', icon: Settings2 },
];

export function Shell({ profile, log, children }: { profile: Profile; log: () => void; children: ReactNode }) {
  const path = usePathname();
  const { demo } = useTracker();
  const initials = profile.full_name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
  return <div className="app-shell">
    <a href="#main-content" className="skip-link">Skip to content</a>
    <aside className="sidebar">
      <Brand />
      <nav className="side-nav" aria-label="Main navigation">
        {nav.map(({ href, label, icon: Icon }) => <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}><Icon size={19} strokeWidth={1.85} />{label}</Link>)}
      </nav>
      <div className="side-bottom">
        <div className="side-automation">
          <span className="side-zap"><Zap size={17} strokeWidth={2.1} /></span>
          <strong>Log after you pay</strong>
          <p>Get a quick prompt when a bank debit alert lands.</p>
          <Link href="/settings#automation">Set up automation <ArrowUpRight size={15} /></Link>
        </div>
        <Link className="side-profile" href="/settings">
          <span className="avatar">{initials}</span>
          <span><strong>{profile.full_name}</strong><small>{demo ? 'Demo workspace' : profile.email}</small></span>
          <ChevronUp size={16} />
        </Link>
      </div>
    </aside>
    <div className="app-content">
      <div className="mobile-top"><Brand />{demo ? <span className="demo-label"><span /> Demo workspace</span> : <Link className="avatar" href="/settings" aria-label="Open your settings">{initials}</Link>}</div>
      <div className="topline">{demo && <span className="demo-label"><span /> Demo workspace</span>}</div>
      <main id="main-content" tabIndex={-1} className="page-content">{children}</main>
    </div>
    <nav className="bottom-nav" aria-label="Mobile navigation">
      {nav.map(({ href, label, icon: Icon }) => <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}><Icon size={21} strokeWidth={1.85} />{label}</Link>)}
    </nav>
    <button className="button floating-log" onClick={log}><Plus size={21} strokeWidth={2.3} /> Log expense</button>
  </div>;
}
