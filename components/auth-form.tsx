'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, CircleCheck, Eye, EyeOff } from 'lucide-react';
import { useActionState, useState } from 'react';
import { authenticate, type AuthMode } from '@/lib/auth-actions';
import { GoogleAuthButton } from './google-auth-button';
import { Brand } from './ui';

const copy = {
  login: { title: 'Welcome back', sub: 'Pick up where you left off with your spending.', button: 'Sign in' },
  signup: { title: 'Start tracking', sub: 'A little clarity for every rupee you spend.', button: 'Create account' },
  forgot: { title: 'Reset your password', sub: 'We’ll email you a secure link to choose a new one.', button: 'Send reset link' },
  reset: { title: 'Choose a new password', sub: 'Set the password you’ll use to sign in to Kharch.', button: 'Update password' },
};

export function AuthForm({ mode, next, expired, configured, googleMessage, canReset = true, code, notice }: { mode: AuthMode; next?: string; expired?: boolean; configured: boolean; googleMessage?: string; canReset?: boolean; code?: string; notice?: string }) {
  const [state, send, pending] = useActionState(authenticate.bind(null, mode), {});
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const words = copy[mode];
  const asksPassword = mode !== 'forgot';
  const confirms = mode === 'signup' || mode === 'reset';
  const score = password.length < 8 ? Number(Boolean(password)) : 2 + Number(/[A-Z]/.test(password) && /[a-z]/.test(password)) + Number(/[^a-zA-Z]/.test(password) && password.length >= 12);
  const strength = ['', 'Too short', 'Fair', 'Good', 'Strong'][score];
  const fieldError = (field: string) => state.fields?.[field]?.[0];
  return <main className="auth-page">
    <div className="auth-aside"><Brand /><div className="hero-decoration" aria-hidden="true">{Array.from({ length: 11 }, (_, index) => <i key={index} style={{ '--ring': index } as React.CSSProperties} />)}</div><div><strong>Know where<br />every rupee goes<span>.</span></strong><p>One place for all your spending, across all your accounts.</p></div></div>
    <section className="auth-panel">
      <div className="auth-card">
        <div className="auth-mobile-brand"><Brand /></div>
        {(mode === 'forgot' || mode === 'reset') && <Link className="text-button back-auth" href="/login"><ArrowLeft size={16} /> Back to sign in</Link>}
        <h1>{words.title}<span className="heading-period">.</span></h1>
        <p className="auth-sub">{words.sub}</p>
        {!configured && <div className="auth-note">Kharch is showing sample data until its Firebase server is connected. <Link href="/">Open the demo <ArrowRight size={15} /></Link></div>}
        {notice && <p className="auth-success" role="status"><CircleCheck size={21} />{notice}</p>}
        {expired && <p className="field-error form-message" role="alert">This link has expired or has already been used. Request a fresh link to continue.</p>}
        {!canReset ? <Link className="button button-primary" href="/forgot-password">Request a reset link</Link> : state.success ? <div className="auth-success" role="status"><CircleCheck size={23} />{state.success}</div> : <form action={send} noValidate>
          <input type="hidden" name="next" value={next ?? '/'} />
          {code && <input type="hidden" name="code" value={code} />}
          {mode === 'signup' && <div className="field"><label htmlFor="auth-name">Full name</label><input id="auth-name" name="name" placeholder="Your name" maxLength={100} autoComplete="name" aria-invalid={Boolean(fieldError('name'))} />{fieldError('name') && <small role="alert" className="field-error">{fieldError('name')}</small>}</div>}
          {mode !== 'reset' && <div className="field"><label htmlFor="auth-email">Email address</label><input id="auth-email" name="email" type="email" placeholder="you@example.com" autoComplete="email" maxLength={254} aria-invalid={Boolean(fieldError('email'))} />{fieldError('email') && <small role="alert" className="field-error">{fieldError('email')}</small>}</div>}
          {asksPassword && <div className="field">
            <label htmlFor="auth-password">Password {mode === 'login' && <Link href="/forgot-password">Forgot password?</Link>}</label>
            <div className="input-action"><input id="auth-password" name="password" type={visible ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={confirms ? 'At least 8 characters' : 'Your password'} autoComplete={confirms ? 'new-password' : 'current-password'} maxLength={72} aria-invalid={Boolean(fieldError('password'))} /><button type="button" className="icon-button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={19} /> : <Eye size={19} />}</button></div>
            {fieldError('password') && <small role="alert" className="field-error">{fieldError('password')}</small>}
            {confirms && <div className="strength" data-score={score}><div aria-hidden="true">{[1, 2, 3, 4].map((index) => <i className={index <= score ? 'filled' : undefined} key={index} />)}</div><span aria-live="polite">{strength || 'Password strength'}</span></div>}
          </div>}
          {confirms && <div className="field"><label htmlFor="auth-confirm">Confirm password</label><div className="input-action"><input id="auth-confirm" name="confirm" type={confirmVisible ? 'text' : 'password'} placeholder="Type it again" autoComplete="new-password" maxLength={72} aria-invalid={Boolean(fieldError('confirm'))} /><button type="button" className="icon-button" aria-label={confirmVisible ? 'Hide confirmation password' : 'Show confirmation password'} onClick={() => setConfirmVisible(!confirmVisible)}>{confirmVisible ? <EyeOff size={19} /> : <Eye size={19} />}</button></div>{fieldError('confirm') && <small role="alert" className="field-error">{fieldError('confirm')}</small>}</div>}
          {state.error && <p className="field-error form-message" role="alert">{state.error}</p>}
          <button className="button button-primary auth-submit" disabled={pending || !configured}>{pending ? 'One moment…' : words.button}<ArrowRight size={18} /></button>
        </form>}
        {(mode === 'login' || mode === 'signup') && !state.success && <div className="auth-provider"><span>or</span><GoogleAuthButton enabled={!googleMessage} setupMessage={googleMessage} next={next} /></div>}
        {mode === 'login' && <p className="auth-foot">New to Kharch? <Link href="/signup">Create an account</Link></p>}
        {mode === 'signup' && <p className="auth-foot">Already have an account? <Link href="/login">Sign in</Link></p>}
      </div>
    </section>
  </main>;
}
