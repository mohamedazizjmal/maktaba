'use client'
import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { House, LibraryBig, LogOut, Menu, MessageCircleQuestion, Search, Target, UserRound, UsersRound, Speech } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import Notifications from './Notifications'

const LINKS = [
  { href: '/home', label: 'Home', icon: House },
  { href: '/dashboard', label: 'Library', icon: LibraryBig },
  { href: '/chat', label: 'Ask AI', icon: MessageCircleQuestion },
  { href: '/social', label: 'Social', icon: UsersRound },
  { href: '/clubs', label: 'Clubs', icon: Speech },
  { href: '/challenges', label: 'Goals', icon: Target },
  { href: '/profile', label: 'Profile', icon: UserRound },
]

export default function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { logout, setUser } = useAuthStore()
  const [signedIn, setSignedIn] = useState<boolean | null>(null)
  const [query, setQuery] = useState('')
  const [menuFor, setMenuFor] = useState<string | null>(null)
  // Book pages can be opened without an account
  const isPublic = pathname.startsWith('/book/')
  const menuOpen = menuFor === pathname

  useEffect(() => {
    const has = !!localStorage.getItem('token')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the token only exists in the browser
    setSignedIn(has)
    if (!has && !isPublic) { router.replace('/login'); return }
    if (has) {
      const slow = setTimeout(() => toast.loading('The server is waking up. This can take up to a minute.', { id: 'waking' }), 4000)
      // An expired session is handled in lib/api
      api.get('/auth/me').then(r => setUser(r.data)).catch(() => {}).finally(() => { clearTimeout(slow); toast.dismiss('waking') })
    }
  }, [isPublic, router, setUser])

  useEffect(() => {
    const page = LINKS.find(l => l.href === pathname)?.label ?? (pathname === '/search' ? 'Search' : null)
    if (page) document.title = `${page} | Maktaba`
  }, [pathname])

  const signOut = () => { logout(); router.push('/') }
  const search = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) router.push(`/search?q=${encodeURIComponent(query.trim())}`)
  }
  const current = (href: string) => (pathname === href ? 'page' as const : undefined)

  if (!signedIn && !(isPublic && signedIn === false)) return <div style={{ minHeight: '100vh' }} aria-busy="true" />

  const brand = (href: string) => (
    <Link href={href} className="brand" aria-label="Maktaba"><Image src="/logo.png" alt="" width={34} height={34} /><span>Maktaba</span></Link>
  )

  return (
    <div className="app">
      <aside className="side">
        {brand(signedIn ? '/home' : '/')}
        <nav aria-label="Main">
          {LINKS.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="side-link" aria-current={current(href)}><Icon size={20} />{label}</Link>
          ))}
        </nav>
        {signedIn && <div className="side-foot"><button type="button" className="side-link" onClick={signOut}><LogOut size={20} />Sign out</button></div>}
      </aside>

      <div style={{ minWidth: 0 }}>
        <header className="top">
          {brand(signedIn ? '/home' : '/')}
          {signedIn ? (
            <>
              <form className="search" role="search" onSubmit={search}>
                <Search size={18} />
                <input className="input" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search books or authors" aria-label="Search books or authors" />
              </form>
              <div className="top-end"><Notifications /></div>
            </>
          ) : <div className="top-end"><Link href="/login" className="btn btn-sm">Sign in</Link></div>}
        </header>
        <main>{children}</main>
      </div>

      {signedIn && (
        <>
          {menuOpen && (
            <div className="sheet">
              {LINKS.slice(4).map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} className="side-link" aria-current={current(href)}><Icon size={20} />{label}</Link>
              ))}
              <button type="button" className="side-link" onClick={signOut}><LogOut size={20} />Sign out</button>
            </div>
          )}
          <nav className="bottom" aria-label="Main">
            {LINKS.slice(0, 4).map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} aria-current={current(href)}><Icon size={22} />{label}</Link>
            ))}
            <button type="button" aria-expanded={menuOpen} onClick={() => setMenuFor(menuOpen ? null : pathname)}><Menu size={22} />More</button>
          </nav>
        </>
      )}
    </div>
  )
}
