'use client';

import { useEffect, useState } from 'react';
import { completeGoogleAuthentication } from '@/lib/google-actions';

const errors: Record<string, string> = {
  'auth/popup-closed-by-user': 'The Google window was closed. Select Continue with Google to try again.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site and try again.',
  'auth/unauthorized-domain': 'This web address needs to be added to Firebase’s authorized domains.',
  'auth/operation-not-allowed': 'Google sign-in needs to be enabled in Firebase Authentication.',
  'auth/network-request-failed': 'Couldn’t reach Google. Check your connection and try again.',
};

export function GoogleAuthButton({ enabled, next, setupMessage }: { enabled: boolean; next?: string; setupMessage?: string }) {
  const [launch, setLaunch] = useState<() => Promise<string>>();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string>();

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    import('@/lib/firebase-browser').then(({ prepareGoogleSignIn }) => {
      if (!active) return;
      const ready = prepareGoogleSignIn();
      setLaunch(() => ready);
    }).catch(() => {
      if (active) setMessage('Couldn’t load Google sign-in. Reload and try again.');
    });
    return () => { active = false; };
  }, [enabled]);

  async function continueWithGoogle() {
    if (!launch || pending) return;
    setMessage(undefined);
    setPending(true);
    try {
      const token = await launch();
      const result = await completeGoogleAuthentication({ token, next });
      if (result.ok) window.location.assign(result.path);
      else setMessage(result.error);
    } catch (error) {
      const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
      setMessage(errors[code] ?? 'Couldn’t connect to Google sign-in. Try again.');
    } finally {
      setPending(false);
    }
  }

  return <div className="google-auth">
    <button className="button button-secondary" type="button" disabled={!enabled || !launch || pending} onClick={continueWithGoogle}>
      {pending ? 'Connecting to Google…' : 'Continue with Google'}
    </button>
    {setupMessage && <small className="muted">{setupMessage}</small>}
    {message && <small className="field-error" role="alert">{message}</small>}
  </div>;
}
