'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { CircleCheck, CircleAlert, X } from 'lucide-react';
import { demoSnapshot } from '@/lib/demo';
import type { Snapshot } from '@/lib/model';

type Toast = { text: string; bad: boolean; id: number };
type Tracker = {
  demo: boolean;
  date: string;
  sample: Snapshot;
  change: (modify: (data: Snapshot) => Snapshot) => void;
  toast: (text: string, bad?: boolean) => void;
};

const context = createContext<Tracker | null>(null);
const storageKey = 'kharch-demo-v1';

export function TrackerProvider({ demo, date, children }: { demo: boolean; date: string; children: ReactNode }) {
  const [sample, setSample] = useState(() => demoSnapshot(date));
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState<Toast>();
  useEffect(() => {
    if (!demo) return;
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const data = JSON.parse(stored);
        if (data.profile && Array.isArray(data.banks) && Array.isArray(data.expenses)) setSample(data);
      }
    } catch { /* Sample data is still available when storage is blocked. */ }
    setLoaded(true);
  }, [demo]);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(storageKey, JSON.stringify(sample)); }
    catch { /* Keep the current sample session usable. */ }
  }, [loaded, sample]);
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(undefined), 4200);
    return () => clearTimeout(timeout);
  }, [notice]);

  return (
    <context.Provider value={{ demo, date, sample, change: setSample, toast: (text, bad = false) => setNotice({ text, bad, id: Date.now() }) }}>
      {children}
      {notice && <div className={'toast ' + (notice.bad ? 'toast-error' : '')} role={notice.bad ? 'alert' : 'status'} key={notice.id}>
        {notice.bad ? <CircleAlert size={20} /> : <CircleCheck size={20} />}
        <span>{notice.text}</span>
        <button type="button" className="icon-button" aria-label="Dismiss message" onClick={() => setNotice(undefined)}><X size={16} /></button>
      </div>}
    </context.Provider>
  );
}

export function useTracker() {
  const value = useContext(context);
  if (!value) throw new Error('TrackerProvider is missing.');
  return value;
}
