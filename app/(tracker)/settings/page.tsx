import { Settings } from '@/components/settings';
import { siteUrl } from '@/lib/config';
import { trackerData } from '@/lib/data';
import { firebaseReady } from '@/lib/firebase-server';

export const metadata = { title: 'Settings' };

export default async function SettingsPage() {
  return <Settings origin={siteUrl} data={firebaseReady() ? await trackerData('/settings', { settings: true }) : undefined} />;
}
