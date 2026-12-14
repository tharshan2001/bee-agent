import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="screen missing">
      <h1>Page not found</h1>
      <p className="muted">That page or product is not here.</p>
      <Link href="/" className="button primary">Go to the shop</Link>
    </div>
  );
}
