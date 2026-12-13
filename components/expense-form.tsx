'use client';

import Link from 'next/link';
import { Check, ChevronDown, Landmark, Plus } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useState, type FormEvent } from 'react';
import { saveExpense } from '@/lib/actions';
import { bankLabel, categories, guessCategory, money, type Category, type Expense, type Snapshot } from '@/lib/model';
import { amountInput, expenseInput } from '@/lib/validation';
import { useTracker } from './tracker-provider';

type Prefill = { amount?: string; bank?: string; purpose?: string; date?: string };

export function ExpenseForm({ data, entry, quick = false, prefill, onSaved }: { data: Snapshot; entry?: Expense; quick?: boolean; prefill?: Prefill; onSaved?: () => void }) {
  const { date, change, demo, toast } = useTracker();
  const matched = data.banks.filter((bank) => prefill?.bank && [bank.id, bank.name, bankLabel(bank)].some((value) => value.toLowerCase() === prefill.bank?.toLowerCase()));
  const [amount, setAmount] = useState(entry ? String(entry.amount) : amountInput.safeParse(prefill?.amount).success ? prefill?.amount ?? '' : '');
  const [purpose, setPurpose] = useState(entry?.purpose ?? prefill?.purpose ?? '');
  const [chosenBank, setBankId] = useState<string | undefined>(entry ? entry.bank_id ?? '' : undefined);
  const bankId = chosenBank ?? (matched.length === 1 ? matched[0].id : '');
  const [category, setCategory] = useState<Category | ''>(entry?.category ?? '');
  const [expenseDate, setExpenseDate] = useState(entry?.expense_date ?? prefill?.date ?? date);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const reduced = useReducedMotion();
  const suggestions = Array.from(new Set([...data.expenses.slice(0, 2).map((expense) => expense.purpose), 'Chai / snacks', 'Food', 'Auto / cab', 'Groceries'])).slice(0, 6);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError('');
    const selected = data.banks.find((bank) => bank.id === bankId);
    const parsed = expenseInput.safeParse({
      amount, purpose, bank_id: selected?.id ?? null, category: category || guessCategory(purpose),
      expense_date: expenseDate || date, source: quick ? 'quick_popup' : 'web',
    });
    const validation = parsed.success ? {} : parsed.error.flatten().fieldErrors;
    if (!selected && (!entry || entry.bank_id)) validation.bank_id = ['Choose a bank account.'];
    setErrors(validation);
    if (!parsed.success || Object.keys(validation).length) return;

    setPending(true);
    try {
      if (demo) {
        const value = parsed.data;
        const snapshot = selected && entry?.bank_id !== selected.id
          ? { bank_account_ref: selected.id, bank_name: selected.name, bank_last_four: selected.last_four, bank_color: selected.color }
          : { bank_account_ref: entry?.bank_account_ref ?? null, bank_name: entry?.bank_name ?? '', bank_last_four: entry?.bank_last_four ?? null, bank_color: entry?.bank_color ?? '#0E7A5F' };
        const updated: Expense = { ...value, ...snapshot, id: entry?.id ?? crypto.randomUUID(), created_at: entry?.created_at ?? new Date().toISOString(), source: entry?.source ?? value.source };
        change((old) => ({ ...old, expenses: entry ? old.expenses.map((item) => item.id === entry.id ? updated : item) : [updated, ...old.expenses] }));
      } else {
        const result = await saveExpense(parsed.data, entry?.id);
        if (!result.ok) { setError(result.error); return; }
      }
      if (quick) setSaved(true);
      else { toast(entry ? 'Expense updated.' : 'Freshly logged.'); onSaved?.(); }
    } catch {
      setError('Couldn’t reach Kharch. Try again when you’re connected.');
    } finally { setPending(false); }
  }

  if (saved) return <div className="success-screen" role="status">
    <motion.span className="success-mark" initial={reduced ? false : { scale: 0.65, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 22 }}><Check size={37} /></motion.span>
    <h2>Freshly logged.</h2><p>{money(Number(amount), true)} went into your ledger.</p>
    <Link className="button button-primary" href="/">Back to overview</Link>
    <button className="text-button" onClick={() => { setAmount(''); setPurpose(''); setCategory(''); setExpenseDate(date); setSaved(false); }}>Log another expense</button>
  </div>;

  return <form className="expense-form" onSubmit={submit} noValidate>
    <div className="field">
      <label htmlFor="expense-amount">How much?</label>
      <div className={'amount-field ' + (errors.amount ? 'invalid' : '')}><span>₹</span><input id="expense-amount" data-dialog-focus name="amount" inputMode="decimal" autoFocus value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0" maxLength={13} aria-invalid={Boolean(errors.amount)} aria-describedby={errors.amount ? 'amount-error' : undefined} /></div>
      {errors.amount && <small id="amount-error" className="field-error">{errors.amount[0]}</small>}
    </div>
    <div className="field">
      <label htmlFor="expense-purpose">What was this for?</label>
      <input id="expense-purpose" value={purpose} onChange={(event) => setPurpose(event.target.value)} placeholder="e.g. Dinner with friends" maxLength={160} aria-invalid={Boolean(errors.purpose)} aria-describedby={errors.purpose ? 'purpose-error' : undefined} />
      {errors.purpose && <small id="purpose-error" className="field-error">{errors.purpose[0]}</small>}
      {!entry && <div className="suggestions" aria-label="Purpose suggestions">{suggestions.map((item) => <button type="button" key={item} className={purpose === item ? 'selected' : undefined} onClick={() => setPurpose(item)}>{item}</button>)}</div>}
    </div>
    <fieldset className="field">
      <legend>Which bank took the hit?</legend>
      {entry && !entry.bank_id && <p className="muted">Saved as {bankLabel({ name: entry.bank_name, last_four: entry.bank_last_four })} (removed account).</p>}
      {data.banks.length > 0 && <div className="bank-picker">{data.banks.map((bank) => <label key={bank.id} className={bankId === bank.id ? 'selected' : undefined} style={{ '--account': bank.color } as React.CSSProperties}>
        <input type="radio" name="bank" value={bank.id} checked={bankId === bank.id} onChange={() => setBankId(bank.id)} />
        <Landmark size={17} /><span>{bankLabel(bank)}</span>{bankId === bank.id && <Check size={15} />}
      </label>)}</div>}
      {!data.banks.length && <Link className="text-button" href="/settings#banks"><Plus size={16} /> Add a bank account</Link>}
      {errors.bank_id && <small className="field-error" role="alert">{errors.bank_id[0]}</small>}
    </fieldset>
    <details className="expense-more" open={entry ? true : undefined}>
      <summary>Category &amp; date <span>Optional</span><ChevronDown size={17} /></summary>
      <div className="two-fields">
        <div className="field"><label htmlFor="expense-category">Category</label><select id="expense-category" value={category} onChange={(event) => setCategory(event.target.value as Category | '')}><option value="">Choose automatically</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></div>
        <div className="field"><label htmlFor="expense-date">Date (IST)</label><input id="expense-date" type="date" min="2000-01-01" max="9999-12-31" value={expenseDate} onChange={(event) => setExpenseDate(event.target.value)} aria-invalid={Boolean(errors.expense_date)} /></div>
      </div>
    </details>
    {errors.expense_date && <small className="field-error" role="alert">{errors.expense_date[0]}</small>}
    {error && <p className="field-error form-message" role="alert">{error}</p>}
    <button className="button button-primary submit-expense" type="submit" disabled={pending}><Check size={20} />{pending ? 'Saving…' : entry ? 'Save changes' : 'Save expense'}</button>
  </form>;
}
