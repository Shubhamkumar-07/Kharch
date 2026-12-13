import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/auth-form';
import { currentFirebaseUser, firebaseReady, firebaseSetupMessage } from '@/lib/firebase-server';

export const metadata = { title: 'Create an account' };

export default async function Signup() {
  if (await currentFirebaseUser()) redirect('/');
  return <AuthForm mode="signup" configured={firebaseReady()} googleMessage={firebaseSetupMessage()} />;
}
