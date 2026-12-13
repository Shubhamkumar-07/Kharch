'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { sessionCookieName, siteUrl } from '@/lib/config';
import { createKharchSession, firebaseReady } from '@/lib/firebase-server';
import { firebaseAccount } from '@/lib/firebase-auth-rest';
import { email, loginInput, resetInput, safeNext, signupInput } from '@/lib/validation';

export type AuthMode = 'login' | 'signup' | 'forgot' | 'reset';
export type AuthState = { error?: string; success?: string; fields?: Record<string, string[] | undefined> };

export async function authenticate(mode: AuthMode, _: AuthState, form: FormData): Promise<AuthState> {
  if (!firebaseReady()) return { error: 'Connect Firebase to use authentication.' };
  const input = Object.fromEntries(form);
  const next = safeNext(input.next);

  if (mode === 'login') {
    const parsed = loginInput.safeParse(input);
    if (!parsed.success) return { fields: parsed.error.flatten().fieldErrors };
    try {
      const { data, error } = await firebaseAccount('signInWithPassword', { ...parsed.data, returnSecureToken: true });
      if (error === 'OPERATION_NOT_ALLOWED') return { error: 'Enable Email/Password in Firebase Authentication.' };
      if (error || !data.idToken) return { error: 'Check your email and password and try again.' };
      const account = await firebaseAccount('lookup', { idToken: data.idToken });
      if (account.error) return { error: 'Couldn’t verify your account. Try again.' };
      if (!account.data.users?.[0]?.emailVerified) {
        const verification = await firebaseAccount('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: data.idToken, continueUrl: siteUrl });
        return { error: verification.error ? 'Confirm your email before signing in.' : 'Check your inbox for a new verification link.' };
      }
      await createKharchSession(data.idToken, 'password');
    } catch {
      return { error: 'Couldn’t start your session. Check the Firebase server setup and try again.' };
    }
    redirect(next);
  }

  if (mode === 'signup') {
    const parsed = signupInput.safeParse(input);
    if (!parsed.success) return { fields: parsed.error.flatten().fieldErrors };
    const { name, email, password } = parsed.data;
    try {
      const { data, error } = await firebaseAccount('signUp', { email, password, returnSecureToken: true });
      if (error === 'EMAIL_EXISTS') return { error: 'This email already has an account. Try signing in or resetting your password.' };
      if (error === 'OPERATION_NOT_ALLOWED') return { error: 'Enable Email/Password in Firebase Authentication.' };
      if (error || !data.idToken) return { error: 'Couldn’t create your account. Check your details and try again.' };
      const update = await firebaseAccount('update', { idToken: data.idToken, displayName: name, returnSecureToken: true });
      const verification = await firebaseAccount('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: update.data.idToken ?? data.idToken, continueUrl: siteUrl });
      if (verification.error) return { error: 'Your account was created. Sign in to request a verification email before opening your tracker.' };
      return { success: 'Check your inbox for a link to confirm your email.' };
    } catch { return { error: 'Couldn’t reach Firebase. Try again.' }; }
  }

  if (mode === 'forgot') {
    const parsed = email.safeParse(input.email);
    if (!parsed.success) return { fields: { email: [parsed.error.issues[0].message] } };
    try {
      const { error } = await firebaseAccount('sendOobCode', { requestType: 'PASSWORD_RESET', email: parsed.data, continueUrl: siteUrl });
      if (error && error !== 'EMAIL_NOT_FOUND') return { error: 'Couldn’t send a reset link. Try again shortly.' };
      return { success: 'If this email has an account, a password reset link is on its way.' };
    } catch { return { error: 'Couldn’t reach Firebase. Try again.' }; }
  }

  if (mode === 'reset') {
    const parsed = resetInput.safeParse(input);
    if (!parsed.success) return { fields: parsed.error.flatten().fieldErrors };
    const code = typeof input.code === 'string' ? input.code : '';
    if (!/^[a-zA-Z0-9_-]{12,512}$/.test(code)) return { error: 'Open a fresh password reset link to continue.' };
    try {
      const { error } = await firebaseAccount('resetPassword', { oobCode: code, newPassword: parsed.data.password });
      if (error) return { error: 'Couldn’t reset your password. Request a fresh link and try again.' };
    } catch { return { error: 'Couldn’t reach Firebase. Try again.' }; }
    (await cookies()).delete(sessionCookieName);
    redirect('/login?status=password-updated');
  }

  return { error: 'Unknown authentication request.' };
}

export async function signOut() {
  (await cookies()).delete(sessionCookieName);
  redirect('/login');
}
