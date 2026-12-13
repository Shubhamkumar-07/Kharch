'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Landmark, Plus, Wallet } from 'lucide-react';
import { useState } from 'react';
import { bankLabel, dateLabel, daysInMonth, money, sumExpenses, type Bank, type Expense, type Snapshot } from '@/lib/model';
import { Shell } from './shell';
import { Dialog, Empty, ExpenseLine, MonthControl } from './ui';
import { ExpenseForm } from './expense-form';
import { useTracker } from './tracker-provider';

const DailyChart = dynamic(() => import('./dashboard-charts').then((charts) => charts.DailyChart), { ssr: false, loading: () => <div className="daily-chart chart-loading" /> });
const SpendDonut = dynamic(() => import('./dashboard-charts').then((charts) => charts.SpendDonut), { ssr: false, loading: () => <div className="surface chart-card chart-loading" /> });

export function Dashboard({ data, month }: { data?: Snapshot; month: string }) {
  const { sample, date } = useTracker();
  const snapshot = data ?? sample;
  const [adding, setAdding] = useState(false);
  const entries = snapshot.expenses.filter((entry) => entry.expense_date.startsWith(month))
    .sort((a, b) => b.expense_date.localeCompare(a.expense_date) || b.created_at.localeCompare(a.created_at));
  const total = sumExpenses(entries);
  const budget = snapshot.profile.monthly_budget;
  const remaining = Math.round((budget - total) * 100) / 100;
  const percentage = budget > 0 ? total / budget * 100 : total ? 100 : 0;
  const status = percentage >= 100 ? 'over' : percentage >= 80 ? 'near' : 'healthy';
  const group = new Map<string, { bank: Bank; expenses: Expense[]; removed?: boolean }>(
    snapshot.banks.map((bank) => [bank.id, { bank, expenses: [] }]),
  );
  for (const entry of entries) {
    const key = entry.bank_account_ref ?? 'removed:' + entry.bank_name;
    if (!group.has(key)) group.set(key, { bank: { id: key, name: entry.bank_name, last_four: entry.bank_last_four, color: entry.bank_color }, expenses: [], removed: true });
    group.get(key)?.expenses.push(entry);
  }
  const breakdown = Array.from(group.values()).map((item) => ({ ...item, total: sumExpenses(item.expenses) }));
  const bankSlices = breakdown.map(({ bank, total }) => ({ name: bankLabel(bank), color: bank.color, value: total }));

  return <Shell profile={snapshot.profile} log={() => setAdding(true)}>
    <header className="page-heading">
      <div><h1>Hey, {snapshot.profile.full_name.split(/\s+/)[0]}<span className="heading-period">.</span></h1><p>Here’s where your money went this month.</p></div>
      <MonthControl month={month} />
    </header>
    <section className={'budget-hero ' + status} aria-labelledby="spend-title">
      <div className="hero-decoration" aria-hidden="true">{Array.from({ length: 11 }, (_, index) => <i key={index} style={{ '--ring': index } as React.CSSProperties} />)}</div>
      <div className="hero-inner">
        <div className="hero-main">
          <div className="hero-label"><span><ArrowDownLeft size={16} strokeWidth={2.4} /></span><h2 id="spend-title">Spent this month</h2></div>
          <strong className="hero-total">{money(total)}</strong>
        </div>
        <div className="hero-safe"><span><Wallet size={16} /> {budget > 0 ? remaining < 0 ? 'Over budget' : 'Safe to spend' : 'Monthly budget'}</span>
          <strong>{money(budget > 0 ? Math.abs(remaining) : 0)}</strong><small>{budget > 0 ? 'of ' + money(budget) + ' monthly budget' : 'Set a budget in Settings'}</small></div>
      </div>
      <div className="hero-progress">
        <div className="progress-track" role="progressbar" aria-label="Monthly budget used" aria-valuenow={Math.min(100, Math.round(percentage))} aria-valuetext={Math.round(percentage) + '% of budget used'}><span style={{ width: Math.min(100, percentage) + '%' }} /></div>
        <div className="hero-progress-label"><span>{Math.round(percentage)}% of budget used</span><span>{dateLabel(month + '-01', { month: 'short' })} 1 – {month === date.slice(0, 7) ? dateLabel(date, { day: 'numeric', month: 'short' }) : dateLabel(month + '-' + daysInMonth(month), { day: 'numeric', month: 'short' })}</span></div>
      </div>
    </section>
    <section className="dashboard-section" aria-labelledby="banks-title">
      <div className="section-heading"><div><h2 id="banks-title">By bank account</h2><p>See which account took the hit.</p></div><Link href="/settings#banks" className="text-button">Manage banks <ArrowUpRight size={16} /></Link></div>
      {breakdown.length ? <div className="bank-strip">{breakdown.map(({ bank, total, expenses, removed }) => <Link href={'/transactions?' + new URLSearchParams({ month, bank: bank.id })} key={bank.id} className="surface bank-card" style={{ '--account': bank.color } as React.CSSProperties}>
        <span className="bank-card-icon"><Landmark size={18} strokeWidth={1.8} /></span><span className="bank-card-name"><span className="bank-dot" />{bank.name}{bank.last_four && <small>•• {bank.last_four}</small>}</span>
        <strong>{money(total, true)}</strong><span className="bank-card-count">{expenses.length} {expenses.length === 1 ? 'transaction' : 'transactions'}{removed ? ' · Removed' : ''}</span>
      </Link>)}</div> : <div className="surface"><Empty title="No bank accounts yet" details="Add an account to see where your money goes." /></div>}
    </section>
    <section className="dashboard-section" aria-labelledby="insights-title">
      <div className="section-heading"><div><h2 id="insights-title">Spending insights</h2></div></div>
      <div className="chart-grid">
        <div className="surface chart-card"><div className="chart-head"><div><h3>Daily spending</h3><p>Expenses by day</p></div><div className="chart-key"><span /> Spend</div></div><DailyChart expenses={entries} month={month} today={date} /></div>
        <SpendDonut expenses={entries} byBank={bankSlices} total={total} />
      </div>
    </section>
    <section className="dashboard-section activity" aria-labelledby="recent-title">
      <div className="section-heading"><div><h2 id="recent-title">Recent activity</h2><p>Freshly logged expenses.</p></div><Link href={'/transactions?month=' + month} className="text-button">View all <ArrowRight size={16} /></Link></div>
      <div className="surface">{entries.length ? entries.slice(0, 5).map((entry) => <ExpenseLine entry={entry} key={entry.id} />) : <Empty title="A clean slate" details="Expenses you log for this month will appear here." />}</div>
    </section>
    <button className="button button-primary mobile-inline-log" onClick={() => setAdding(true)}><Plus size={20} /> Log expense</button>
    {adding && <Dialog title="Log an expense" close={() => setAdding(false)}><ExpenseForm data={snapshot} onSaved={() => setAdding(false)} /></Dialog>}
  </Shell>;
}
