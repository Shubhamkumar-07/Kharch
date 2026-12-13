import 'server-only';

import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { firestore, session } from '@/lib/firebase-server';
import { daysInMonth, type Bank, type Expense, type Profile, type Snapshot } from '@/lib/model';

const defaultBanks = [
  ['SBI', '#206CBD'], ['HDFC', '#244273'], ['ICICI', '#C56833'], ['Axis', '#973A59'], ['Kotak', '#C94A4E'], ['Cash', '#218468'],
];

export const newWebhookKey = () => randomBytes(16).toString('hex');
export const digest = (value: string) => createHash('sha256').update(value).digest('hex');
export const bankIdentity = ({ name, last_four }: Pick<Bank, 'name' | 'last_four'>) => digest(name.trim().toLowerCase() + '\n' + (last_four ?? ''));
export const bankFields = (bank: Bank) => ({
  bank_id: bank.id,
  bank_account_ref: bank.id,
  bank_name: bank.name,
  bank_last_four: bank.last_four,
  bank_color: bank.color,
});

async function userProfile(user: DecodedIdToken) {
  const db = firestore();
  const ref = db.collection('profiles').doc(user.uid);
  const existing = await ref.get();
  if (existing.exists) return ref;
  const key = newWebhookKey();
  const name = typeof user.name === 'string' ? user.name.trim().slice(0, 100) : '';
  const profile: Profile = {
    full_name: name || user.email!.split('@')[0].slice(0, 100),
    email: user.email!,
    monthly_budget: 15000,
    webhook_api_key: key,
  };
  await db.runTransaction(async (tx) => {
    if ((await tx.get(ref)).exists) return;
    tx.create(ref, profile);
    tx.create(db.collection('webhookKeys').doc(digest(key)), { uid: user.uid });
    defaultBanks.forEach(([name, color], index) => {
      const id = randomUUID();
      const bank: Bank = { id, name, color, last_four: null };
      tx.create(ref.collection('banks').doc(id), { ...bank, created_at: new Date(Date.now() + index).toISOString() });
      tx.create(ref.collection('bankNames').doc(bankIdentity(bank)), { id });
    });
  });
  return ref;
}

export async function trackerAccount(path = '/') {
  const { db, user } = await session(path);
  return { db, ref: await userProfile(user) };
}

export async function trackerData(path: string, options: { month?: string; settings?: boolean; suggestions?: boolean } = {}): Promise<Snapshot> {
  const { ref } = await trackerAccount(path);
  const collection = ref.collection('expenses');
  const readExpenses = options.month
    ? collection.where('expense_date', '>=', options.month + '-01').where('expense_date', '<=', options.month + '-' + daysInMonth(options.month)).orderBy('expense_date', 'desc').get()
    : options.suggestions ? collection.orderBy('created_at', 'desc').limit(25).get() : undefined;
  const [profile, banks, expenses] = await Promise.all([ref.get(), ref.collection('banks').orderBy('created_at').get(), readExpenses]);
  const { webhook_api_key, ...publicProfile } = profile.data() as Profile;
  const accounts = banks.docs.map((bank) => bank.data() as Bank);
  const bankIds = new Set(accounts.map(({ id }) => id));
  return {
    profile: options.settings ? { ...publicProfile, webhook_api_key } : publicProfile,
    banks: accounts,
    expenses: expenses?.docs.map((document) => {
      const { receipt: _receipt, ...entry } = document.data() as Expense & { receipt?: string };
      void _receipt;
      return { ...entry, bank_id: entry.bank_id && bankIds.has(entry.bank_id) ? entry.bank_id : null };
    }) ?? [],
  };
}
