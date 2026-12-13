import { QuickAdd } from '@/components/quick-add';
import { firebaseReady } from '@/lib/firebase-server';
import { trackerData } from '@/lib/data';
import { dateInput } from '@/lib/validation';

export const metadata = { title: 'Log an expense' };

export default async function QuickAddPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const value = (key: string, size: number) => typeof query[key] === 'string' ? query[key].slice(0, size) : undefined;
  const date = dateInput.safeParse(query.date);
  const prefill = { amount: value('amount', 13), bank: value('bank', 60), purpose: value('purpose', 160), date: date.success ? date.data : undefined };
  const next = new URLSearchParams();
  for (const [key, value] of Object.entries(prefill)) if (value) next.set(key, value);
  const path = '/quick-add' + (next.size ? '?' + next : '');
  return <QuickAdd data={firebaseReady() ? await trackerData(path, { suggestions: true }) : undefined} prefill={prefill} />;
}
