import { NextRequest, NextResponse } from 'next/server';
import { siteUrl } from '@/lib/config';
import { firebaseAccount } from '@/lib/firebase-auth-rest';
import { firebaseReady } from '@/lib/firebase-server';

function go(path: string) {
  return NextResponse.redirect(new URL(path, siteUrl), { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function GET(request: NextRequest) {
  const mode = request.nextUrl.searchParams.get('mode');
  const code = request.nextUrl.searchParams.get('oobCode');
  if (!firebaseReady() || !code || !/^[a-zA-Z0-9_-]{12,512}$/.test(code)) return go('/login?status=expired');
  if (mode === 'resetPassword') return go('/reset-password?' + new URLSearchParams({ oobCode: code }));
  if (mode !== 'verifyEmail') return go('/login?status=expired');
  try {
    const { error } = await firebaseAccount('update', { oobCode: code });
    return go(error ? '/login?status=expired' : '/login?status=email-verified');
  } catch {
    return go('/login?status=expired');
  }
}
