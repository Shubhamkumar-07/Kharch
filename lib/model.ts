export const categories = ['Food', 'Travel', 'Shopping', 'Bills', 'Subscriptions', 'Transfer', 'Medical', 'General'] as const;
export type Category = (typeof categories)[number];
export type Source = 'web' | 'quick_popup' | 'automation_webhook';

export type Profile = { full_name: string; email: string; monthly_budget: number; webhook_api_key?: string };
export type Bank = { id: string; name: string; last_four: string | null; color: string };
export type Expense = {
  id: string;
  amount: number;
  purpose: string;
  bank_id: string | null;
  bank_account_ref: string | null;
  bank_name: string;
  bank_last_four: string | null;
  bank_color: string;
  category: Category;
  expense_date: string;
  created_at: string;
  source: Source;
};
export type Snapshot = { profile: Profile; banks: Bank[]; expenses: Expense[] };

export const zone = 'Asia/Kolkata';
const dateFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' });
const moneyFormatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const exactFormatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 2 });

export function today(now = new Date()) {
  const parts = Object.fromEntries(dateFormatter.formatToParts(now).map(({ type, value }) => [type, value]));
  return [parts.year, parts.month, parts.day].join('-');
}

export function money(value: number, exact = false) {
  return (exact && Math.round(value * 100) % 100 !== 0 ? exactFormatter : moneyFormatter).format(value);
}

export function monthKey(value: unknown) {
  return typeof value === 'string' && /^[2-9]\d{3}-(0[1-9]|1[0-2])$/.test(value) ? value : today().slice(0, 7);
}

export function shiftMonth(month: string, step: number) {
  const [year, index] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, index - 1 + step, 1));
  return date.getUTCFullYear() + '-' + String(date.getUTCMonth() + 1).padStart(2, '0');
}

export function daysInMonth(month: string) {
  const [year, index] = month.split('-').map(Number);
  return new Date(Date.UTC(year, index, 0)).getUTCDate();
}

export function dateLabel(value: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('en-IN', { ...options, timeZone: zone }).format(new Date(value + 'T00:00:00Z'));
}

export function sumExpenses(expenses: Expense[]) {
  return expenses.reduce((total, expense) => total + Math.round(expense.amount * 100), 0) / 100;
}

export function bankLabel(bank: Pick<Bank, 'name' | 'last_four'>) {
  return bank.last_four ? bank.name + ' • ' + bank.last_four : bank.name;
}

export function guessCategory(purpose: string): Category {
  const keywords: [Category, RegExp][] = [
    ['Food', /\b(chai|tea|coffee|food|lunch|dinner|breakfast|snacks?|zomato|swiggy|restaurant|pizza|biryani|grocer(?:y|ies))\b/i],
    ['Travel', /\b(uber|ola|rapido|metro|cab|auto|fuel|petrol|train|flight|parking)\b/i],
    ['Subscriptions', /\b(netflix|spotify|prime|subscription|youtube|icloud)\b/i],
    ['Bills', /\b(rent|wifi|internet|electricity|water|recharge|bill)\b/i],
    ['Shopping', /\b(amazon|flipkart|myntra|clothes|shoes|shopping|books?|blinkit)\b/i],
    ['Medical', /\b(pharmacy|doctor|medicine|hospital|clinic|medical)\b/i],
    ['Transfer', /\b(transfer|sent|split)\b/i],
  ];
  return keywords.find(([, pattern]) => pattern.test(purpose))?.[0] ?? 'General';
}
