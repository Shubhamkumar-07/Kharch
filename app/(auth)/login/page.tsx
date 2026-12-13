import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/auth-form';
import { currentFirebaseUser, firebaseReady, firebaseSetupMessage } from '@/lib/firebase-server';
import { safeNext } from '@/lib/validation';

export const metadata = { title: 'Sign in' };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; status?: string }> }) {
  const query = await searchParams;
  if (await currentFirebaseUser()) redirect('/');
  const notice = query.status === 'email-verified' ? 'Your email is verified. You can sign in now.'
    : query.status === 'password-updated' ? 'Your password is updated. Sign in with your new password.' : undefined;
  return <AuthForm mode="login" next={safeNext(query.next)} expired={query.status === 'expired'} configured={firebaseReady()} googleMessage={firebaseSetupMessage()} notice={notice} />;
}
