import { NextResponse } from 'next/server';

export function middleware() {
  const response = NextResponse.next();
  // Private pages and actions verify the Firebase session on the server.
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export const config = { matcher: ['/', '/quick-add', '/transactions', '/settings', '/login', '/signup'] };
