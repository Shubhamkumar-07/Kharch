import { Ledger } from '@/components/ledger';
import { firebaseReady } from '@/lib/firebase-server';
import { trackerData } from '@/lib/data';
import { monthKey } from '@/lib/model';

export const metadata = { title: 'Transactions' };

export default async function Transactions({ searchParams }: { searchParams: Promise<{ month?: string; bank?: string }> }) {
  const query = await searchParams;
  const month = monthKey(query.month);
  const bank = typeof query.bank === 'string' ? query.bank.slice(0, 100) : '';
  const path = '/transactions?' + new URLSearchParams({ month, ...(bank && { bank }) });
  return <Ledger key={bank} month={month} initialBank={bank} data={firebaseReady() ? await trackerData(path, { month }) : undefined} />;
}
