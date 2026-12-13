'use server';

import { z } from 'zod';
import { createKharchSession, firebaseReady } from '@/lib/firebase-server';
import { safeNext } from '@/lib/validation';

const request = z.object({
  token: z.string().min(100).max(8192).regex(/^[A-Za-z0-9_.-]+$/),
  next: z.string().max(1000).optional(),
}).strict();

export async function completeGoogleAuthentication(input: unknown) {
  const parsed = request.safeParse(input);
  if (!firebaseReady() || !parsed.success) return { ok: false as const, error: 'Google sign-in is unavailable.' };
  try {
    await createKharchSession(parsed.data.token, 'google.com');
    return { ok: true as const, path: safeNext(parsed.data.next) };
  } catch {
    return { ok: false as const, error: 'Couldn’t start your Google session. Check the Firebase server setup and try again.' };
  }
}
