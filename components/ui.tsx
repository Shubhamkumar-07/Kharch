'use client';

import Link from 'next/link';
import { ArrowDownLeft, ArrowLeftRight, Banknote, ChevronLeft, ChevronRight, CircleEllipsis, Coffee, Landmark, ReceiptText, ShoppingBag, Smartphone, Stethoscope, TrainFront, X } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { bankLabel, dateLabel, money, shiftMonth, type Category, type Expense } from '@/lib/model';

const icons = { Food: Coffee, Travel: TrainFront, Shopping: ShoppingBag, Bills: ReceiptText, Subscriptions: Smartphone, Transfer: ArrowLeftRight, Medical: Stethoscope, General: CircleEllipsis };

export function CategoryIcon({ category }: { category: Category }) {
  const Icon = icons[category] ?? Banknote;
  return <span className={'category-icon category-' + category.toLowerCase()}><Icon size={18} strokeWidth={1.8} /></span>;
}

export function Brand({ href = '/' }: { href?: string }) {
  return <Link href={href} className="brand" aria-label="Kharch home"><span className="brand-mark"><ArrowDownLeft size={22} strokeWidth={2.5} /></span><span>kharch<span className="brand-period">.</span></span></Link>;
}

export function BankBadge({ name, lastFour, color }: { name: string; lastFour: string | null; color: string }) {
  return <span className="bank-badge" style={{ backgroundColor: color + '12' }}><span className="bank-dot" style={{ backgroundColor: color }} />{bankLabel({ name, last_four: lastFour })}</span>;
}

export function MonthControl({ month, path = '/' }: { month: string; path?: string }) {
  return <div className="month-control" aria-label="Select month">
    {month > '2000-01' ? <Link href={path + '?month=' + shiftMonth(month, -1)} aria-label="Previous month" scroll={false}><ChevronLeft size={17} /></Link> : <button disabled aria-label="Previous month"><ChevronLeft size={17} /></button>}
    <span>{dateLabel(month + '-01', { month: 'long', year: 'numeric' })}</span>
    {month < '9999-12' ? <Link href={path + '?month=' + shiftMonth(month, 1)} aria-label="Next month" scroll={false}><ChevronRight size={17} /></Link> : <button disabled aria-label="Next month"><ChevronRight size={17} /></button>}
  </div>;
}

export function ExpenseLine({ entry, children }: { entry: Expense; children?: ReactNode }) {
  return <div className="expense-row">
    <CategoryIcon category={entry.category} />
    <div className="expense-description"><strong>{entry.purpose}</strong><span>{entry.category} <i /> {dateLabel(entry.expense_date, { day: 'numeric', month: 'short' })}</span></div>
    <BankBadge name={entry.bank_name} lastFour={entry.bank_last_four} color={entry.bank_color} />
    <strong className="expense-amount">{money(entry.amount, true)}</strong>
    {children}
  </div>;
}

export function Empty({ title, details }: { title: string; details: string }) {
  return <div className="empty"><span className="empty-icon"><Landmark size={23} strokeWidth={1.6} /></span><strong>{title}</strong><p>{details}</p></div>;
}

export function Dialog({ title, close, children, sheet = true }: { title: string; close: () => void; children: ReactNode; sheet?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const reduced = useReducedMotion();
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.showModal();
    element.querySelector<HTMLInputElement>('[data-dialog-focus]')?.focus({ preventScroll: true });
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { element.close(); document.body.style.overflow = previous; };
  }, []);
  return <dialog ref={ref} className={'dialog ' + (sheet ? 'dialog-sheet' : '')} aria-labelledby={id}
    onCancel={(event) => { event.preventDefault(); close(); }}
    onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
    <motion.div className="dialog-body" initial={reduced ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
      <div className="dialog-head"><h2 id={id}>{title}</h2><button type="button" className="icon-button" aria-label="Close dialog" onClick={close}><X size={20} /></button></div>
      {children}
    </motion.div>
  </dialog>;
}

export function Confirm({ title, details, action, close, run, pending }: { title: string; details: string; action: string; close: () => void; run: () => void; pending: boolean }) {
  return <Dialog title={title} close={close} sheet={false}>
    <p className="confirm-copy">{details}</p>
    <div className="dialog-actions"><button className="button button-secondary" onClick={close}>Cancel</button><button className="button button-danger" disabled={pending} onClick={run}>{pending ? 'Working…' : action}</button></div>
  </Dialog>;
}
