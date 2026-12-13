import 'server-only';

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { applicationDefault, cert, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { sessionCookieName, siteUrl } from '@/lib/config';
import { firebaseConfig, firebaseConfigured } from '@/lib/firebase-config';
import { safeNext } from '@/lib/validation';

const localKey = resolve('firebase-service-account.json');
const sessionDuration = 5 * 24 * 60 * 60 * 1000;

export function firebaseSetupMessage() {
  if (!firebaseConfigured) return 'Add the Firebase web app settings to connect Kharch.';
  if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim() && !process.env.GOOGLE_APPLICATION_CREDENTIALS &&
    process.env.FIREBASE_USE_APPLICATION_DEFAULT_CREDENTIALS !== 'true' && !existsSync(localKey)) {
    return 'Firebase web settings are loaded. Add the Firebase server key to connect your accounts and expenses.';
  }
  return undefined;
}

export function firebaseReady() {
  return firebaseSetupMessage() === undefined;
}

function adminApp() {
  const name = 'kharch-server';
  const existing = getApps().find((app) => app.name === name);
  if (existing) return existing;
  const inline = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  let credential = applicationDefault();
  if (inline || (!process.env.GOOGLE_APPLICATION_CREDENTIALS && existsSync(localKey))) {
    const settings = JSON.parse(inline || readFileSync(localKey, 'utf8')) as ServiceAccount & { project_id?: string };
    if ((settings.projectId ?? settings.project_id) !== firebaseConfig.projectId) {
      throw new Error('The Firebase server key belongs to a different project.');
    }
    credential = cert(settings);
  }
  return initializeApp({ projectId: firebaseConfig.projectId, credential }, name);
}

export function firebaseAuth() {
  return getAuth(adminApp());
}

export function firestore() {
  return getFirestore(adminApp());
}

export const currentFirebaseUser = cache(async () => {
  if (!firebaseReady()) return null;
  const value = (await cookies()).get(sessionCookieName)?.value;
  if (!value) return null;
  try {
    const user = await firebaseAuth().verifySessionCookie(value, true);
    return user.email_verified && user.email ? user : null;
  } catch {
    return null;
  }
});

export const session = cache(async (next = '/') => {
  const user = await currentFirebaseUser();
  if (!user) redirect('/login?' + new URLSearchParams({ next: safeNext(next) }));
  return { db: firestore(), user };
});

export async function createKharchSession(token: string, provider: 'password' | 'google.com'): Promise<DecodedIdToken> {
  const auth = firebaseAuth();
  const user = await auth.verifyIdToken(token, true);
  if (user.firebase.sign_in_provider !== provider || !user.email_verified || !user.email ||
    Math.floor(Date.now() / 1000) - user.auth_time > 300) {
    throw new Error('A fresh, verified sign-in is required.');
  }
  const value = await auth.createSessionCookie(token, { expiresIn: sessionDuration });
  (await cookies()).set(sessionCookieName, value, {
    httpOnly: true, secure: siteUrl.startsWith('https:'), sameSite: 'lax', path: '/', maxAge: sessionDuration / 1000,
  });
  return user;
}
