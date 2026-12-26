import Image from 'next/image'
import Link from 'next/link'
import Bookcase from './Bookcase'
import WakeServer from './WakeServer'

export default function AuthFrame({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <main className="auth">
      <WakeServer />
      <div className="auth-form">
        <Link href="/" className="brand" style={{ marginBottom: 44 }}><Image src="/logo.png" alt="" width={38} height={38} />Maktaba</Link>
        <h1>{title}</h1>
        <p className="muted" style={{ margin: '8px 0 28px' }}>{intro}</p>
        {children}
      </div>
      <div className="auth-art"><Bookcase /></div>
    </main>
  )
}
