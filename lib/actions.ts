'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { bankFields, bankIdentity, digest, newWebhookKey, trackerAccount } from '@/lib/data';
import type { Bank, Expense } from '@/lib/model';
import { bankInput, expenseInput, profileInput, uuid } from '@/lib/validation';

type Mutation = { ok: true; key?: string } | { ok: false; error: string };
const failed = (error: string): Mutation => ({ ok: false, error });

function refresh() {
  for (const path of ['/', '/transactions', '/settings', '/quick-add']) revalidatePath(path);
}

export async function saveExpense(input: unknown, id?: string): Promise<Mutation> {
  const parsed = expenseInput.safeParse(input);
  if (!parsed.success) return failed(parsed.error.issues[0].message);
  if (id !== undefined && !uuid.safeParse(id).success) return failed('Invalid expense.');
  const { db, ref } = await trackerAccount();
  const { source, bank_id, ...fields } = parsed.data;
  const expenseId = id ?? randomUUID();
  const record = ref.collection('expenses').doc(expenseId);

  try {
    const issue = await db.runTransaction(async (tx) => {
      const [existing, bank] = await Promise.all([
        id ? tx.get(record) : undefined,
        bank_id ? tx.get(ref.collection('banks').doc(bank_id)) : undefined,
      ]);
      if (id && !existing?.exists) return 'This expense could not be found.';
      if (bank_id && !bank?.exists) return 'This bank account is no longer available.';
      if (!id && !bank?.exists) return 'Choose which bank took the hit.';

      const previous = existing?.data() as Expense | undefined;
      if (!bank_id && previous?.bank_id && (await tx.get(ref.collection('banks').doc(previous.bank_id))).exists) {
        return 'Choose a bank for this expense.';
      }
      const snapshot = bank && bank_id !== previous?.bank_id ? bankFields(bank.data() as Bank) : {};
      if (id) tx.update(record, { ...fields, ...snapshot });
      else tx.create(record, { ...fields, ...snapshot, id: expenseId, source, created_at: new Date().toISOString() });
    });

    if (issue) return failed(issue);
  } catch { return failed('Couldn’t save this expense. Try again.'); }
  refresh();
  return { ok: true };
}

export async function removeExpense(id: string): Promise<Mutation> {
  if (!uuid.safeParse(id).success) return failed('Invalid expense.');
  const { db, ref } = await trackerAccount();
  const record = ref.collection('expenses').doc(id);
  try {
    const didDelete = await db.runTransaction(async (tx) => {
      const row = (await tx.get(record)).data();
      if (!row) return false;
      if (typeof row.receipt === 'string') tx.delete(ref.collection('automationReceipts').doc(row.receipt));
      tx.delete(record);
      return true;
    });
    if (!didDelete) return failed('This expense could not be found.');
  } catch { return failed('Couldn’t delete this expense.'); }
  refresh();
  return { ok: true };
}

export async function saveBank(input: unknown, id?: string): Promise<Mutation> {
  const parsed = bankInput.safeParse(input);
  if (!parsed.success) return failed(parsed.error.issues[0].message);
  if (id !== undefined && !uuid.safeParse(id).success) return failed('Invalid bank account.');
  const { db, ref } = await trackerAccount('/settings');
  const bank = { id: id ?? randomUUID(), ...parsed.data };
  const record = ref.collection('banks').doc(bank.id);
  const names = ref.collection('bankNames');
  const name = names.doc(bankIdentity(bank));
  try {
    const issue = await db.runTransaction(async (tx) => {
      const [existing, reserved] = await Promise.all([id ? tx.get(record) : undefined, tx.get(name)]);
      if (id && !existing?.exists) return 'This bank account could not be found.';
      if (reserved.exists && reserved.get('id') !== bank.id) return 'That account already exists. Add its last four digits to distinguish it.';
      if (existing?.exists) {
        const previous = bankIdentity(existing.data() as Bank);
        if (previous !== name.id) tx.delete(names.doc(previous));
        tx.update(record, bank);
      } else {
        tx.create(record, { ...bank, created_at: new Date().toISOString() });
      }
      if (!reserved.exists) tx.create(name, { id: bank.id });
    });
    if (issue) return failed(issue);
  } catch { return failed('Couldn’t save this bank account.'); }
  refresh();
  return { ok: true };
}

export async function removeBank(id: string): Promise<Mutation> {
  if (!uuid.safeParse(id).success) return failed('Invalid bank account.');
  const { db, ref } = await trackerAccount('/settings');
  const record = ref.collection('banks').doc(id);
  try {
    const didDelete = await db.runTransaction(async (tx) => {
      const bank = (await tx.get(record)).data() as Bank | undefined;
      if (!bank) return false;
      tx.delete(ref.collection('bankNames').doc(bankIdentity(bank)));
      tx.delete(record);
      return true;
    });
    if (!didDelete) return failed('This bank account could not be found.');
  } catch { return failed('Couldn’t remove this bank account.'); }
  refresh();
  return { ok: true };
}

export async function saveProfile(input: unknown): Promise<Mutation> {
  const parsed = profileInput.safeParse(input);
  if (!parsed.success) return failed(parsed.error.issues[0].message);
  const { ref } = await trackerAccount('/settings');
  try { await ref.update(parsed.data); }
  catch { return failed('Couldn’t save your settings.'); }
  refresh();
  return { ok: true };
}

export async function rotateKey(): Promise<Mutation> {
  const { db, ref } = await trackerAccount('/settings');
  const key = newWebhookKey();
  const keys = db.collection('webhookKeys');
  try {
    await db.runTransaction(async (tx) => {
      const current = (await tx.get(ref)).get('webhook_api_key') as string;
      tx.delete(keys.doc(digest(current)));
      tx.create(keys.doc(digest(key)), { uid: ref.id });
      tx.update(ref, { webhook_api_key: key });
    });
  } catch { return failed('Couldn’t regenerate the key.'); }
  refresh();
  return { ok: true, key };
}
