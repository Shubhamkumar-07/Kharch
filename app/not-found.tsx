import Link from 'next/link';

export default function NotFound() {
  return <main className="quick-page"><section className="quick-sheet error-page"><h1>Page not found.</h1><Link href="/" className="button button-primary">Back to overview</Link></section></main>;
}
