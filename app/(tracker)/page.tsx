import { Dashboard } from '@/components/dashboard';
import { firebaseReady } from '@/lib/firebase-server';
import { trackerData } from '@/lib/data';
import { monthKey } from '@/lib/model';

export default async function Home({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const month = monthKey((await searchParams).month);
  return <Dashboard month={month} data={firebaseReady() ? await trackerData('/?month=' + month, { month }) : undefined} />;
}
