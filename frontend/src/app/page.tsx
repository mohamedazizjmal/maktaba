import Image from 'next/image'
import Link from 'next/link'
import Bookcase from '@/components/Bookcase'
import Spines from '@/components/Spines'
import { Bar, Cover, Glow } from '@/components/ui'

export default function Landing() {
  return (
    <main className="land">
      <nav className="wrap land-nav" aria-label="Main">
        <Link href="/" className="brand" style={{ marginRight: 'auto' }}><Image src="/logo.png" alt="" width={38} height={38} />Maktaba</Link>
        <a href="#features" className="hide-s">Features</a>
        <a href="#about" className="hide-s">About</a>
        <Link href="/login">Sign in</Link>
        <Link href="/register" className="btn btn-primary hide-s">Create account</Link>
      </nav>

      <section className="hero">
        <div className="wrap">
          <div className="hero-copy">
            <h1>Your reading life, <br />on one shelf</h1>
            <p>Keep track of every book, ask an AI about any of them without spoilers, and read along with friends. Maktaba (<span lang="ar" style={{ fontFamily: 'var(--display)' }}>مكتبة</span>) is Arabic for library, and it&rsquo;s free.</p>
            <div className="actions">
              <Link href="/register" className="btn btn-primary btn-lg">Create a free account</Link>
              <Link href="/login" className="btn btn-lg">Sign in</Link>
            </div>
          </div>
        </div>
        <Bookcase />
      </section>

      <div className="wrap" id="features">
        <section className="feature">
          <div>
            <h2>Know what page you&rsquo;re on</h2>
            <p>Sort books into Want to read, Reading and Read. Save your page when you stop, then rate and review the book when you finish.</p>
          </div>
          <div className="now" aria-hidden="true">
            <Glow src="https://covers.openlibrary.org/b/id/8739376-M.jpg" />
            <Cover src="https://covers.openlibrary.org/b/id/8739376-M.jpg" title="Circe" />
            <div>
              <h2>Circe</h2>
              <p className="muted" style={{ marginBottom: 20 }}>Madeline Miller</p>
              <Bar percent={54} label="Example progress" />
              <p className="small muted" style={{ marginTop: 10 }}>Page 212 of 393</p>
            </div>
          </div>
        </section>

        <section className="feature">
          <div>
            <h2>Ask about a book, skip the ending</h2>
            <p>Talk through themes, characters or what to read next. Spoiler-safe mode is on until you turn it off.</p>
          </div>
          <div style={{ display: 'grid', gap: 20 }}>
            <p className="msg-user" style={{ justifySelf: 'end' }}>I just started Dune. Why does everyone care so much about spice?</p>
            <p className="msg-ai">It extends life, sharpens the mind and makes travel between stars possible, and it is found on only one planet. Whoever holds Arrakis holds everyone else&rsquo;s future. I&rsquo;ll leave who that turns out to be for you to find out.</p>
          </div>
        </section>

        <section className="feature">
          <div>
            <h2>Set a goal and fill the shelf</h2>
            <p>Choose how many books you want to read this year. Each one you finish takes its place, and the leaderboard shows how other readers are doing.</p>
          </div>
          <Spines goal={24} read={15} />
        </section>

        <section className="pair" style={{ padding: '40px 0 80px' }}>
          <div><h3>Recommendations with reasons</h3><p className="muted" style={{ marginTop: 8 }}>Suggestions come from the books you shelve and rate, and each one says why it was picked.</p></div>
          <div><h3>Friends and followers</h3><p className="muted" style={{ marginTop: 8 }}>Follow other readers to see what they start, finish and review.</p></div>
          <div><h3>Book clubs</h3><p className="muted" style={{ marginTop: 8 }}>Start a club or join one, then talk about the book in the group chat.</p></div>
        </section>
      </div>

      <section className="closing" id="about">
        <Image src="/logo.png" alt="" width={84} height={84} style={{ margin: '0 auto 24px' }} />
        <h2>Built by a reader, for readers</h2>
        <p>Maktaba began as a data science engineering project: an attempt at what Goodreads could have been. Its book data comes from Open Library.</p>
        <Link href="/register" className="btn btn-primary btn-lg">Create a free account</Link>
      </section>

      <footer><div className="wrap">Maktaba {new Date().getFullYear()}. Made with Next.js, FastAPI, Supabase, Groq and Open Library.</div></footer>
    </main>
  )
}
