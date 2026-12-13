import { z } from 'zod';
import { categories, today } from './model';

export const uuid = z.uuid();
export const email = z.string().trim().max(254).pipe(z.email('Enter a valid email address.'));
export const password = z.string().min(8, 'Use at least 8 characters.').max(72, 'Use at most 72 characters.').refine(
  (value) => new TextEncoder().encode(value).length <= 72, 'Use at most 72 bytes.',
);
export const fullName = z.string().trim().min(2, 'Enter your full name.').max(100);
export const loginInput = z.object({ email, password: z.string().min(1, 'Enter your password.').max(72) });
const confirmedPassword = { password, confirm: z.string() };
export const signupInput = z.object({ name: fullName, email, ...confirmedPassword }).refine(
  (value) => value.password === value.confirm, { path: ['confirm'], message: 'Passwords do not match.' },
);
export const resetInput = z.object(confirmedPassword).refine(
  (value) => value.password === value.confirm, { path: ['confirm'], message: 'Passwords do not match.' },
);

const monetary = (max: number, allowZero = false) => z.union([z.number(), z.string().trim().regex(/^\d{1,10}(?:\.\d{1,2})?$/, 'Enter an amount with up to 2 decimal places.')])
  .transform(Number)
  .refine((number) => Number.isFinite(number) && number <= max && number >= (allowZero ? 0 : 0.01) && Math.abs(Math.round(number * 100) - number * 100) < 0.0002,
    allowZero ? 'Enter a valid budget.' : 'Enter a positive amount with up to 2 decimal places.');
export const amountInput = monetary(9_999_999_999.99);
export const dateInput = z.iso.date('Enter a valid date.').refine((date) => date >= '2000-01-01' && date <= '9999-12-31', 'Enter a date from 2000 onwards.');
const purpose = z.string().trim().min(1, 'Tell us what this was for.').max(160);
const category = z.enum(categories);
export const expenseInput = z.object({
  amount: amountInput,
  purpose,
  bank_id: uuid.nullable(),
  category,
  expense_date: dateInput.default(() => today()),
  source: z.enum(['web', 'quick_popup']),
});
export const bankInput = z.object({
  name: z.string().trim().min(1, 'Enter a bank name.').max(48),
  last_four: z.union([z.string().regex(/^\d{4}$/, 'Enter exactly four digits.'), z.literal('')]).transform((value) => value || null),
  color: z.string().regex(/^#[0-9a-f]{6}$/i, 'Choose a valid colour.'),
});
export const profileInput = z.object({ full_name: fullName, monthly_budget: monetary(9_999_999_999.99, true) });
export const webhookKey = z.string().regex(/^[a-f0-9]{32}$/);
export const idempotencyKey = z.string().regex(/^[a-zA-Z0-9_.:-]{1,128}$/);
export const webhookInput = z.object({
  amount: amountInput,
  purpose,
  bank: z.string().trim().min(1).max(60),
  date: dateInput.default(() => today()),
  category: category.optional(),
}).strict();

export function safeNext(value: unknown) {
  if (typeof value !== 'string' || value.length > 1000 || !value.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u0020]/.test(value)) return '/';
  const url = new URL(value, 'https://kharch.invalid');
  if (url.origin !== 'https://kharch.invalid' || !['/', '/quick-add', '/settings', '/transactions'].includes(url.pathname)) return '/';
  return url.pathname + url.search;
}
