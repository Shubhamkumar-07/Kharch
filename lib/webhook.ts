import 'server-only';

import { randomUUID } from 'node:crypto';
import { bankFields, digest } from '@/lib/data';
import { firestore } from '@/lib/firebase-server';
import { bankLabel, guessCategory, type Bank, type Category } from '@/lib/model';

type Input = { amount: number; purpose: string; bank: string; date: string; category?: Category };

export async function logWebhookExpense(key: string, input: Input, retry: string | null) {
  const db = firestore();
  const keyRef = db.collection('webhookKeys').doc(digest(key));
  return db.runTransaction(async (tx) => {
    const owner = (await tx.get(keyRef)).get('uid');
    if (typeof owner !== 'string') return { status: 401, error: 'Invalid or missing API key.' } as const;
    const profile = db.collection('profiles').doc(owner);
    const receipt = retry ? profile.collection('automationReceipts').doc(digest(retry)) : undefined;
    const replay = receipt && (await tx.get(receipt)).get('expense_id');
    if (typeof replay === 'string') return { status: 200, id: replay, created: false } as const;

    const hint = input.bank.toLowerCase();
    const accounts = (await tx.get(profile.collection('banks'))).docs
      .map((doc) => doc.data() as Bank)
      .filter((bank) => [bank.id, bank.name, bankLabel(bank)].some((value) => value.toLowerCase() === hint));
    if (!accounts.length) return { status: 400, error: 'No saved bank matches that account.' } as const;
    if (accounts.length > 1) return { status: 400, error: 'Use the bank UUID or its name followed by • and the last four digits.' } as const;

    const id = randomUUID();
    tx.create(profile.collection('expenses').doc(id), {
      id, ...bankFields(accounts[0]), amount: input.amount, purpose: input.purpose, expense_date: input.date,
      category: input.category ?? guessCategory(input.purpose), source: 'automation_webhook', created_at: new Date().toISOString(),
      ...(receipt && { receipt: receipt.id }),
    });
    if (receipt) tx.create(receipt, { expense_id: id });
    return { status: 201, id, created: true } as const;
  });
}
