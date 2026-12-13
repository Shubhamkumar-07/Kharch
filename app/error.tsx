'use client';

import Link from 'next/link';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="quick-page"><section className="quick-sheet error-page"><h1>Kharch couldn’t load.</h1><p>Try again in a moment.</p><button className="button button-primary" onClick={reset}>Try again</button><Link href="/" className="text-button">Back to overview</Link></section></main>;
}
