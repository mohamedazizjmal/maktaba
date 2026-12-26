import Image from 'next/image'
import Link from 'next/link'
import Bookcase from '@/components/Bookcase'
import Spines from '@/components/Spines'
import WakeServer from '@/components/WakeServer'
import { Avatar, Bar, Cover, Glow, Stars } from '@/components/ui'

export default function Landing() {
  return (
    <main className="land">
      <WakeServer />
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
          <div className="now fills" aria-hidden="true">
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

        <section className="feature flip">
          <div>
            <h2>Ask about a book, skip the ending</h2>
            <p>Talk through themes, characters or what to read next. Spoiler-safe mode is on until you turn it off.</p>
          </div>
          <div className="talk">
            <p className="msg-user" style={{ justifySelf: 'end' }}>I just started Dune. Why does everyone care so much about spice?</p>
            <p className="msg-ai">It extends life, sharpens the mind and makes travel between stars possible, and it is found on only one planet. Whoever holds Arrakis holds everyone else&rsquo;s future. I&rsquo;ll leave who that turns out to be for you to find out.</p>
          </div>
        </section>

        <section className="feature">
          <div>
            <h2>Set a goal and fill the shelf</h2>
            <p>Choose how many books you want to read this year. Each one you finish takes its place, and the leaderboard shows how other readers are doing.</p>
          </div>
          <div className="grows">
            <Spines goal={18} read={11} />
            <p className="muted" style={{ marginTop: 4 }}><b style={{ color: 'var(--text)' }}>11 of 18</b> books read</p>
          </div>
        </section>

        <section className="trio">
          <div>
            <div className="scene" aria-hidden="true">
              <div className="scene-books">
                <Cover src="https://covers.openlibrary.org/b/id/11480483-M.jpg" title="The Name of the Wind" />
                <Cover src="https://covers.openlibrary.org/b/id/8739376-M.jpg" title="Circe" />
                <Cover src="https://covers.openlibrary.org/b/id/14627509-M.jpg" title="The Hobbit" />
              </div>
              <p className="small" style={{ color: 'var(--purple-soft)' }}>Because you like fantasy</p>
            </div>
            <h3>Recommendations with reasons</h3>
            <p>Suggestions come from the books you shelve and rate, and each one says why it was picked.</p>
          </div>
          <div>
            <div className="scene" aria-hidden="true">
              <div className="row"><Avatar name="Lina" size={38} /><p className="small"><b>Lina</b> finished Beloved<br /><Stars value={5} size={14} /></p></div>
              <div className="row"><Avatar name="Omar" size={38} /><p className="small"><b>Omar</b> started The Prophet</p></div>
            </div>
            <h3>Friends and followers</h3>
            <p>Follow other readers to see what they start, finish and review.</p>
          </div>
          <div>
            <div className="scene" aria-hidden="true">
              <p className="msg-user small" style={{ alignSelf: 'flex-start', background: 'rgba(255, 255, 255, 0.1)', borderRadius: '16px 16px 16px 4px' }}>Chapter 9. I need to talk.</p>
              <p className="msg-user small">No spoilers, I&rsquo;m on 7!</p>
            </div>
            <h3>Book clubs</h3>
            <p>Start a club or join one, then talk about the book in the group chat.</p>
          </div>
        </section>
      </div>

      <section className="closing" id="about">
        <span className="closing-word" lang="ar" aria-hidden="true">مكتبة</span>
        <Image src="/logo.png" alt="" width={84} height={84} style={{ margin: '0 auto 24px' }} />
        <h2>Built by a reader, for readers</h2>
        <p>Maktaba began as a data science engineering project: an attempt at what Goodreads could have been. Its book data comes from Open Library.</p>
        <Link href="/register" className="btn btn-primary btn-lg">Create a free account</Link>
      </section>

      <footer><div className="wrap">Maktaba {new Date().getFullYear()}. Made with Next.js, FastAPI, Supabase, Groq and Open Library.</div></footer>
    </main>
  )
}
