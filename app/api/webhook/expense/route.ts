import { NextRequest, NextResponse } from 'next/server';
import { firebaseReady } from '@/lib/firebase-server';
import { logWebhookExpense } from '@/lib/webhook';
import { idempotencyKey, webhookInput, webhookKey } from '@/lib/validation';

export const runtime = 'nodejs';
const json = (body: object, status: number) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

async function readJson(request: NextRequest) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Missing body');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let body = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 4096) {
        await reader.cancel();
        throw new Error('Payload too large');
      }
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode()) as unknown;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: NextRequest) {
  const key = webhookKey.safeParse(request.headers.get('x-api-key') ?? request.nextUrl.searchParams.get('key'));
  if (!key.success) return json({ error: 'Invalid or missing API key.' }, 401);
  const retry = idempotencyKey.nullable().safeParse(request.headers.get('idempotency-key'));
  if (!retry.success) return json({ error: 'Invalid Idempotency-Key header.' }, 400);

  let body: unknown;
  try { body = await readJson(request); }
  catch { return json({ error: 'Send a valid JSON body up to 4 KB.' }, 400); }

  const parsed = webhookInput.safeParse(body);
  if (!parsed.success) return json({ error: 'Invalid expense.', fields: parsed.error.flatten().fieldErrors }, 400);
  if (!firebaseReady()) return json({ error: 'Webhook is unavailable.' }, 503);
  try {
    const result = await logWebhookExpense(key.data, parsed.data, retry.data);
    return 'error' in result
      ? json({ error: result.error }, result.status)
      : json({ id: result.id, created: result.created }, result.status);
  } catch {
    return json({ error: 'Couldn’t log the expense.' }, 500);
  }
}
