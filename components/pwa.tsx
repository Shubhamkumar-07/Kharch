'use client';

import { useEffect } from 'react';

export function Pwa() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Kharch still works online if service workers are unavailable.
    });
  }, []);
  return null;
}
