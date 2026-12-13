import 'server-only';

import { firebaseConfig } from '@/lib/firebase-config';

type FirebaseAccountResponse = {
  idToken?: string;
  email?: string;
  emailVerified?: boolean;
  users?: { emailVerified?: boolean }[];
  error?: { message?: string };
};

export async function firebaseAccount(operation: 'signUp' | 'signInWithPassword' | 'update' | 'sendOobCode' | 'resetPassword' | 'lookup', fields: object) {
  const response = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:' + operation + '?' + new URLSearchParams({
    key: firebaseConfig.apiKey ?? '',
  }), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fields), cache: 'no-store' });
  const data = await response.json() as FirebaseAccountResponse;
  return { data, error: response.ok ? undefined : data.error?.message ?? 'REQUEST_FAILED' };
}
