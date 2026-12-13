'use client';

import Link from 'next/link';
import { ArrowDownLeft, X } from 'lucide-react';
import type { Snapshot } from '@/lib/model';
import { ExpenseForm } from './expense-form';
import { useTracker } from './tracker-provider';

export function QuickAdd({ data, prefill }: { data?: Snapshot; prefill: { amount?: string; bank?: string; purpose?: string; date?: string } }) {
  const { sample } = useTracker();
  return <main className="quick-page">
    <section className="quick-sheet" aria-labelledby="quick-title">
      <div className="quick-title"><span className="brand-mark"><ArrowDownLeft size={22} strokeWidth={2.5} /></span><div><h1 id="quick-title">Log an expense</h1><p>Put that payment in its place.</p></div><Link href="/" className="icon-button" aria-label="Close quick add"><X size={21} /></Link></div>
      <ExpenseForm data={data ?? sample} prefill={prefill} quick />
    </section>
  </main>;
}
