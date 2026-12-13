import { AuthForm } from '@/components/auth-form';
import { firebaseReady } from '@/lib/firebase-server';

export const metadata = { title: 'Choose a new password' };

export default async function ResetPassword({ searchParams }: { searchParams: Promise<{ oobCode?: string }> }) {
  const { oobCode } = await searchParams;
  const code = typeof oobCode === 'string' && /^[a-zA-Z0-9_-]{12,512}$/.test(oobCode) ? oobCode : undefined;
  return <AuthForm mode="reset" configured={firebaseReady()} canReset={Boolean(code)} code={code} />;
}
