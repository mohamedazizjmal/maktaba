import Link from 'next/link'

export default function NotFound() {
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
      <div className="empty">
        <h1 style={{ color: 'var(--text)', marginBottom: 10 }}>This page isn&rsquo;t on our shelves</h1>
        <p>The link may be old or mistyped.</p>
        <Link href="/home" className="btn btn-primary">Go to your home page</Link>
      </div>
    </main>
  )
}
