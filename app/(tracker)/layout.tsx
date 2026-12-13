import { TrackerProvider } from '@/components/tracker-provider';
import { firebaseReady } from '@/lib/firebase-server';
import { today } from '@/lib/model';
import type { ReactNode } from 'react';

export const dynamic = 'force-dynamic';

export default function TrackerLayout({ children }: { children: ReactNode }) {
  return <TrackerProvider demo={!firebaseReady()} date={today()}>{children}</TrackerProvider>;
}
