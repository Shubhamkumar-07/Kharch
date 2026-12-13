'use client';

import Link from 'next/link';
import { ChevronDown, Copy, Eye, EyeOff, FlaskConical, Landmark, LogOut, Pencil, Plus, RefreshCw, Smartphone, Trash2, Zap } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { removeBank, rotateKey, saveBank, saveProfile } from '@/lib/actions';
import { signOut } from '@/lib/auth-actions';
import { bankLabel, type Bank, type Snapshot } from '@/lib/model';
import { bankInput, profileInput } from '@/lib/validation';
import { Confirm, Dialog, Empty } from './ui';
import { ExpenseForm } from './expense-form';
import { Shell } from './shell';
import { useTracker } from './tracker-provider';

const colors = ['#206CBD', '#244273', '#C56833', '#973A59', '#C94A4E', '#218468', '#726A63'];

export function Settings({ data, origin }: { data?: Snapshot; origin: string }) {
  const { demo, sample, change, toast } = useTracker();
  const snapshot = data ?? sample;
  const { profile, banks } = snapshot;
  const [logging, setLogging] = useState(false);
  const [bankEditor, setBankEditor] = useState<Bank | 'new'>();
  const [deleting, setDeleting] = useState<Bank>();
  const [rotating, setRotating] = useState(false);
  const [pending, setPending] = useState(false);
  const [testing, setTesting] = useState(false);
  const [visible, setVisible] = useState(false);
  const [testBank, setTestBank] = useState('');
  const key = profile.webhook_api_key;
  const webhookUrl = origin + '/api/webhook/expense';
  const quickUrl = origin + '/quick-add';
  const currentTestBank = banks.find((bank) => bank.id === testBank) ?? banks[0];

  async function copy(value: string, text: string) {
    try { await navigator.clipboard.writeText(value); toast(text); }
    catch { toast('Couldn’t copy. Select and copy the text manually.', true); }
  }

  async function remove() {
    if (!deleting || pending) return;
    setPending(true);
    try {
      if (demo) change((old) => ({
        ...old, banks: old.banks.filter((bank) => bank.id !== deleting.id),
        expenses: old.expenses.map((entry) => entry.bank_id === deleting.id ? { ...entry, bank_id: null } : entry),
      }));
      else {
        const result = await removeBank(deleting.id);
        if (!result.ok) { toast(result.error, true); return; }
      }
      toast('Bank account removed.');
      setDeleting(undefined);
    } catch { toast('Couldn’t remove the bank account. Try again.', true); }
    finally { setPending(false); }
  }

  async function regenerate() {
    setPending(true);
    try {
      const result = await rotateKey();
      if (!result.ok) { toast(result.error, true); return; }
      setVisible(false);
      setRotating(false);
      toast('New API key ready. Update your phone automation.');
    } catch { toast('Couldn’t regenerate the key. Try again.', true); }
    finally { setPending(false); }
  }

  async function test() {
    if (!key || !currentTestBank) return;
    setTesting(true);
    try {
      const response = await fetch('/api/webhook/expense', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({ amount: 1, purpose: 'Automation test', bank: currentTestBank.id, category: 'General' }),
      });
      if (!response.ok) throw new Error();
      toast('₹1 test expense logged in Transactions.');
    } catch { toast('Test failed. Check the webhook configuration and try again.', true); }
    finally { setTesting(false); }
  }

  return <Shell profile={profile} log={() => setLogging(true)}>
    <header className="page-heading"><div><h1>Settings<span className="heading-period">.</span></h1><p>Make Kharch work the way you spend.</p></div>
      {demo ? <Link className="button button-secondary" href="/login">Sign in</Link> : <form action={signOut}><button className="button button-secondary"><LogOut size={18} /> Sign out</button></form>}
    </header>
    <div className="settings-grid">
      <section className="surface settings-card">
        <div className="settings-heading"><div><h2>Your profile</h2><p>Set the budget you want to keep an eye on.</p></div></div>
        <ProfileForm key={profile.full_name + profile.monthly_budget} profile={profile} />
      </section>
      <section className="surface settings-card" id="banks">
        <div className="settings-heading"><div><h2>Bank accounts</h2><p>Give each account a name, colour, and optional last four digits.</p></div><button className="button button-secondary" onClick={() => setBankEditor('new')}><Plus size={17} /> Add bank</button></div>
        {banks.length ? <div className="settings-banks">{banks.map((bank) => <div className="settings-bank" key={bank.id}>
          <span className="bank-card-icon" style={{ '--account': bank.color } as React.CSSProperties}><Landmark size={18} /></span><strong>{bankLabel(bank)}</strong>
          <button className="icon-button" onClick={() => setBankEditor(bank)} aria-label={'Edit ' + bankLabel(bank)}><Pencil size={17} /></button>
          <button className="icon-button delete-action" onClick={() => setDeleting(bank)} aria-label={'Remove ' + bankLabel(bank)}><Trash2 size={17} /></button>
        </div>)}</div> : <Empty title="No bank accounts yet" details="Add an account to start logging expenses." />}
      </section>
      <section className="surface settings-card automation" id="automation">
        <div className="settings-heading"><div><span className="automation-icon"><Zap size={22} /></span><h2>Payment pop-up setup</h2><p>Use a phone automation to open Quick Add after a bank alert or when you leave a payment app.</p></div><Link href="/quick-add" className="button button-secondary"><Smartphone size={17} /> Open Quick Add</Link></div>
        <div className="automation-fields">
          <div className="field"><label htmlFor="quick-url">Quick Add URL</label><div className="input-action"><input id="quick-url" readOnly value={quickUrl} /><button className="icon-button" aria-label="Copy Quick Add URL" onClick={() => copy(quickUrl, 'Quick Add URL copied.')}><Copy size={18} /></button></div></div>
          <div className="field"><label htmlFor="webhook-url">Webhook URL</label><div className="input-action"><input id="webhook-url" readOnly value={webhookUrl} /><button className="icon-button" aria-label="Copy webhook URL" onClick={() => copy(webhookUrl, 'Webhook URL copied.')}><Copy size={18} /></button></div></div>
          <div className="field"><label htmlFor="webhook-key">API key</label><div className="input-action"><input id="webhook-key" readOnly value={key ? visible ? key : '••••••••••••••••••••••••••••••••' : ''} placeholder="Available in a connected account" />
            <button className="icon-button" disabled={!key} aria-label={visible ? 'Hide API key' : 'Reveal API key'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            <button className="icon-button" disabled={!key} aria-label="Copy API key" onClick={() => key && copy(key, 'API key copied.')}><Copy size={18} /></button>
          </div></div>
        </div>
        <div className="automation-actions">
          <button className="button button-secondary" disabled={!key} onClick={() => setRotating(true)}><RefreshCw size={17} /> Regenerate key</button>
          {banks.length > 0 && <select className="filter-select" aria-label="Test expense bank account" value={currentTestBank?.id} onChange={(event) => setTestBank(event.target.value)}>{banks.map((bank) => <option key={bank.id} value={bank.id}>{bankLabel(bank)}</option>)}</select>}
          <button className="button button-primary" disabled={!key || !currentTestBank || testing} onClick={test}><FlaskConical size={17} /> {testing ? 'Sending…' : 'Send ₹1 test expense'}</button>
        </div>
        <div className="setup-guide">
          <details open><summary>Bank debit SMS <span>Recommended</span><ChevronDown size={18} /></summary>
            <p>A bank debit alert can trigger the prompt regardless of the app used to pay. Match your bank’s actual sender and wording. Alert timing depends on the bank and your phone.</p>
            <h3>iPhone · Shortcuts</h3><ol><li>Open <strong>Shortcuts → Automation → New Automation → Message</strong>. Choose the bank sender if available, and enter a phrase such as <strong>debited</strong> under Message Contains. Create additional rules for phrases such as <strong>spent</strong> or <strong>paid</strong>.</li><li>Choose <strong>Run Immediately</strong> where available, then add the <strong>Open URLs</strong> action with the Quick Add URL above. If iOS asks to open the browser, unlock the phone and tap the prompt.</li></ol>
            <h3>Android · MacroDroid or Tasker</h3><ol><li>In MacroDroid use <strong>SMS Received</strong>. In Tasker create an <strong>Event → Phone → Received Text</strong> profile. Filter by bank sender and debit wording (for example <code>(?i)\b(debited|spent|paid)\b</code> where regex is supported).</li><li>Set the action to open the Quick Add URL using <strong>Open Website</strong> or <strong>Browse URL</strong>. If Android blocks background launches, post a notification with the URL as its tap action. Grant the permissions your chosen trigger asks for.</li></ol>
          </details>
          <details><summary>When a payment app closes <ChevronDown size={18} /></summary>
            <p>This opens Quick Add when you leave a selected app, including visits where you didn’t pay. Choose one trigger method per payment to avoid duplicate prompts.</p>
            <h3>iPhone · Shortcuts</h3><p>Create an <strong>App</strong> automation, select GPay, PhonePe, Paytm, CRED, or your bank app, choose <strong>Is Closed</strong> and <strong>Run Immediately</strong>, then use <strong>Open URLs</strong> with the Quick Add URL.</p>
            <h3>Android · MacroDroid or Tasker</h3><p>Use MacroDroid’s <strong>Application Launched/Closed → Application Closed</strong> trigger or a Tasker <strong>Application</strong> profile with an exit task. Select your payment apps and open the Quick Add URL or show a tappable notification.</p>
          </details>
          <details><summary>Pre-fill a prompt or log in the background <ChevronDown size={18} /></summary>
            <p>Pass the extracted amount and URL-encoded bank name to <code>/quick-add?amount=350&amp;bank=HDFC</code>. For two accounts with the same name, use the account label (e.g. <strong>HDFC • 4821</strong>) and let the sheet ask when the match is ambiguous.</p>
            <p>For background logging, Shortcuts can use <strong>Get Contents of URL</strong> and Android can use <strong>HTTP Request</strong>. Send a POST to your webhook URL with <code>Content-Type: application/json</code> and your key in <code>x-api-key</code>.</p>
            <pre>{'{\n  "amount": 450,\n  "purpose": "Dinner with friends",\n  "bank": "HDFC • 4821",\n  "category": "Food"\n}'}</pre>
            <p>Use the confirmed debit amount and account. Include a stable <code>Idempotency-Key</code>, such as the bank’s reference number prefixed by the bank name, if your automation retries. Keep your key inside the phone automation.</p>
          </details>
        </div>
      </section>
    </div>
    {logging && <Dialog title="Log an expense" close={() => setLogging(false)}><ExpenseForm data={snapshot} onSaved={() => setLogging(false)} /></Dialog>}
    {bankEditor && <Dialog title={bankEditor === 'new' ? 'Add a bank account' : 'Edit bank account'} close={() => setBankEditor(undefined)}><BankForm bank={bankEditor === 'new' ? undefined : bankEditor} close={() => setBankEditor(undefined)} /></Dialog>}
    {deleting && <Confirm title="Remove this bank account?" details={'Past expenses will keep the ' + bankLabel(deleting) + ' label. Use another account for future expenses.'} action="Remove account" close={() => { if (!pending) setDeleting(undefined); }} run={remove} pending={pending} />}
    {rotating && <Confirm title="Regenerate the API key?" details="Phone automations using the current key will need the new key." action="Regenerate key" close={() => { if (!pending) setRotating(false); }} run={regenerate} pending={pending} />}
  </Shell>;
}

function ProfileForm({ profile }: { profile: Snapshot['profile'] }) {
  const { demo, change, toast } = useTracker();
  const [fields, setFields] = useState<Record<string, string[] | undefined>>({});
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = profileInput.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    setFields(parsed.success ? {} : parsed.error.flatten().fieldErrors);
    if (!parsed.success || pending) return;
    setPending(true);
    try {
      if (demo) change((old) => ({ ...old, profile: { ...old.profile, ...parsed.data } }));
      else {
        const result = await saveProfile(parsed.data);
        if (!result.ok) { toast(result.error, true); return; }
      }
      toast('Profile saved.');
    } catch { toast('Couldn’t save your profile. Try again.', true); }
    finally { setPending(false); }
  }

  return <form className="settings-form" onSubmit={submit} noValidate>
    <div className="field"><label htmlFor="full-name">Full name</label><input id="full-name" name="full_name" defaultValue={profile.full_name} maxLength={100} autoComplete="name" aria-invalid={Boolean(fields.full_name)} />{fields.full_name && <small className="field-error" role="alert">{fields.full_name[0]}</small>}</div>
    <div className="field"><label htmlFor="profile-email">Email</label><input id="profile-email" readOnly value={profile.email} /></div>
    <div className="field"><label htmlFor="monthly-budget">Monthly budget (₹)</label><input id="monthly-budget" name="monthly_budget" defaultValue={profile.monthly_budget} maxLength={13} inputMode="decimal" aria-invalid={Boolean(fields.monthly_budget)} />{fields.monthly_budget && <small className="field-error" role="alert">{fields.monthly_budget[0]}</small>}</div>
    <button className="button button-primary" disabled={pending}>{pending ? 'Saving…' : 'Save profile'}</button>
  </form>;
}

function BankForm({ bank, close }: { bank?: Bank; close: () => void }) {
  const { demo, sample, change, toast } = useTracker();
  const [color, setColor] = useState(bank?.color ?? colors[0]);
  const [fields, setFields] = useState<Record<string, string[] | undefined>>({});
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = bankInput.safeParse({ ...Object.fromEntries(new FormData(event.currentTarget)), color });
    setFields(parsed.success ? {} : parsed.error.flatten().fieldErrors);
    if (!parsed.success || pending) return;
    setPending(true);
    try {
      if (demo) {
        if (sample.banks.some((account) => account.id !== bank?.id && account.name.toLowerCase() === parsed.data.name.toLowerCase() && account.last_four === parsed.data.last_four)) {
          setFields({ name: ['This account already exists. Add its last four digits to distinguish it.'] });
          return;
        }
        const updated = { ...parsed.data, id: bank?.id ?? crypto.randomUUID() };
        change((old) => ({ ...old, banks: bank ? old.banks.map((account) => account.id === bank.id ? updated : account) : [...old.banks, updated] }));
      } else {
        const result = await saveBank({ ...parsed.data, last_four: parsed.data.last_four ?? '' }, bank?.id);
        if (!result.ok) { setFields({ name: [result.error] }); return; }
      }
      toast(bank ? 'Bank account updated.' : 'Bank account added.');
      close();
    } catch { toast('Couldn’t save the bank account. Try again.', true); }
    finally { setPending(false); }
  }

  return <form className="settings-form" onSubmit={submit} noValidate>
    <div className="field"><label htmlFor="bank-name">Bank name</label><input id="bank-name" data-dialog-focus name="name" autoFocus defaultValue={bank?.name} placeholder="e.g. HDFC" maxLength={48} aria-invalid={Boolean(fields.name)} />{fields.name && <small className="field-error" role="alert">{fields.name[0]}</small>}</div>
    <div className="field"><label htmlFor="last-four">Last four digits <small>Optional</small></label><input id="last-four" name="last_four" defaultValue={bank?.last_four ?? ''} placeholder="4821" inputMode="numeric" maxLength={4} aria-invalid={Boolean(fields.last_four)} />{fields.last_four && <small className="field-error" role="alert">{fields.last_four[0]}</small>}</div>
    <fieldset className="field"><legend>Account colour</legend><div className="color-options">
      {colors.map((value) => <button key={value} type="button" aria-label={'Use colour ' + value} aria-pressed={value.toLowerCase() === color.toLowerCase()} style={{ backgroundColor: value }} onClick={() => setColor(value)} />)}
      <input type="color" aria-label="Custom account colour" value={color} onChange={(event) => setColor(event.target.value)} />
    </div></fieldset>
    <button className="button button-primary" disabled={pending}>{pending ? 'Saving…' : 'Save bank account'}</button>
  </form>;
}
