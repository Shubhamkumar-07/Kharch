'use client';

import { Download, Pencil, Search, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { bankLabel, categories, money, sumExpenses, type Expense, type Snapshot } from '@/lib/model';
import { removeExpense } from '@/lib/actions';
import { Shell } from './shell';
import { Confirm, Dialog, Empty, ExpenseLine, MonthControl } from './ui';
import { ExpenseForm } from './expense-form';
import { useTracker } from './tracker-provider';

function exportLedger(expenses: Expense[], month: string) {
  const cell = (value: string) => '"' + (/^[\s]*[=+\-@]|^[\t\r\n]/.test(value) ? "'" + value : value).replaceAll('"', '""') + '"';
  const csv = ['Date,Amount (INR),Purpose,Bank,Category,Source', ...expenses.map((entry) => [
    entry.expense_date, entry.amount.toFixed(2), entry.purpose, bankLabel({ name: entry.bank_name, last_four: entry.bank_last_four }), entry.category, entry.source,
  ].map(cell).join(','))].join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'kharch-' + month + '.csv';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Ledger({ data, month, initialBank }: { data?: Snapshot; month: string; initialBank: string }) {
  const { demo, sample, change, toast } = useTracker();
  const snapshot = data ?? sample;
  const [bank, setBank] = useState(initialBank);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Expense | 'new'>();
  const [deleting, setDeleting] = useState<Expense>();
  const [pending, setPending] = useState(false);
  const bankOptions = new Map(snapshot.banks.map((entry) => [entry.id, bankLabel(entry)]));
  const inMonth = snapshot.expenses.filter((entry) => entry.expense_date.startsWith(month));
  for (const entry of inMonth) if (entry.bank_account_ref && !bankOptions.has(entry.bank_account_ref)) {
    bankOptions.set(entry.bank_account_ref, bankLabel({ name: entry.bank_name, last_four: entry.bank_last_four }) + ' (removed)');
  }
  const entries = inMonth.filter((entry) => (!bankOptions.has(bank) || entry.bank_account_ref === bank)
    && (!category || entry.category === category) && entry.purpose.toLocaleLowerCase('en-IN').includes(search.trim().toLocaleLowerCase('en-IN')))
    .sort((a, b) => b.expense_date.localeCompare(a.expense_date) || b.created_at.localeCompare(a.created_at));

  async function remove() {
    if (!deleting || pending) return;
    setPending(true);
    try {
      if (demo) change((old) => ({ ...old, expenses: old.expenses.filter((entry) => entry.id !== deleting.id) }));
      else {
        const result = await removeExpense(deleting.id);
        if (!result.ok) { toast(result.error, true); return; }
      }
      setDeleting(undefined);
      toast('Expense deleted.');
    } catch { toast('Couldn’t delete the expense. Try again.', true); }
    finally { setPending(false); }
  }

  return <Shell profile={snapshot.profile} log={() => setEditing('new')}>
    <header className="page-heading"><div><h1>Transactions<span className="heading-period">.</span></h1><p>Every little spend, in one place.</p></div>
      <button className="button button-secondary" disabled={!entries.length} onClick={() => { exportLedger(entries, month); toast('CSV downloaded.'); }}><Download size={19} /> Export CSV</button></header>
    <div className="surface ledger-tools">
      <div className="search-field"><Search size={19} /><input aria-label="Search expenses by purpose" placeholder="Search by purpose…" value={search} onChange={(event) => setSearch(event.target.value)} />{search && <button className="icon-button" onClick={() => setSearch('')} aria-label="Clear search"><X size={16} /></button>}</div>
      <div className="ledger-filters">
        <MonthControl month={month} path="/transactions" />
        <select className="filter-select" aria-label="Filter by bank account" value={bankOptions.has(bank) ? bank : ''} onChange={(event) => setBank(event.target.value)}>
          <option value="">All accounts</option>{Array.from(bankOptions, ([id, name]) => <option value={id} key={id}>{name}</option>)}
        </select>
        <select className="filter-select" aria-label="Filter by category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
        {(bank || category || search) && <button className="text-button" onClick={() => { setSearch(''); setCategory(''); setBank(''); }}>Clear filters</button>}
      </div>
    </div>
    <div className="ledger-summary" aria-live="polite"><span>{entries.length} {entries.length === 1 ? 'transaction' : 'transactions'}</span><strong>{money(sumExpenses(entries), true)} <span>total</span></strong></div>
    <div className="surface ledger-list">{entries.length ? entries.map((entry) => <ExpenseLine key={entry.id} entry={entry}>
      <div className="row-actions"><button className="icon-button" aria-label={'Edit ' + entry.purpose} onClick={() => setEditing(entry)}><Pencil size={17} /></button><button className="icon-button delete-action" aria-label={'Delete ' + entry.purpose} onClick={() => setDeleting(entry)}><Trash2 size={17} /></button></div>
    </ExpenseLine>) : <Empty title="No matching expenses" details="Try another search, change your filters, or log an expense." />}</div>
    {editing && <Dialog title={editing === 'new' ? 'Log an expense' : 'Edit expense'} close={() => setEditing(undefined)}><ExpenseForm data={snapshot} entry={editing === 'new' ? undefined : editing} onSaved={() => setEditing(undefined)} /></Dialog>}
    {deleting && <Confirm title="Delete this expense?" details={deleting.purpose + ' · ' + money(deleting.amount, true) + ' will be removed from your ledger.'} action="Delete expense" close={() => { if (!pending) setDeleting(undefined); }} run={remove} pending={pending} />}
  </Shell>;
}
