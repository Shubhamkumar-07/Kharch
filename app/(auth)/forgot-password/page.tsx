import { AuthForm } from '@/components/auth-form';
import { firebaseReady } from '@/lib/firebase-server';

export const metadata = { title: 'Reset your password' };

export default async function ForgotPassword({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  return <AuthForm mode="forgot" expired={(await searchParams).status === 'expired'} configured={firebaseReady()} />;
}
