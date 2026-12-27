'use client'
import { Suspense, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { SendHorizontal } from 'lucide-react'
import api from '@/lib/api'
import { Book, errorText } from '@/lib/books'

interface Message { role: 'user' | 'assistant'; content: string; failed?: boolean }

/** The model answers in light Markdown: show its bullets, headings, bold and italics. */
function formatAnswer(text: string) {
  return text
    .replace(/^([ \t]*)[*-][ \t]+/gm, '$1• ')
    .replace(/^#{1,6}[ \t]+(.+)$/gm, (_, title: string) => `**${title.replace(/\*\*/g, '')}**`)
    .split(/(\*\*.+?\*\*(?!\*)|\*[^*\n]+\*|(?<!\w)_[^_\n]+_(?!\w))/g)
    .map((part, i) => {
      if (i % 2 === 0) return part
      if (!part.startsWith('**')) return <em key={i}>{part.slice(1, -1)}</em>
      // Book titles are often italic inside bold
      return <strong key={i}>{part.slice(2, -2).replace(/\*|(?<!\w)_|_(?!\w)/g, '')}</strong>
    })
}

function Chat({ bookId }: { bookId: string | null }) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [spoilerSafe, setSpoilerSafe] = useState(true)
  const [book, setBook] = useState<Book | null>(null)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (bookId) api.get(`/books/${bookId}`).then(r => setBook(r.data)).catch(() => {})
  }, [bookId])
  useEffect(() => { if (messages.length) end.current?.scrollIntoView({ block: 'end' }) }, [messages, loading])

  const send = async (text: string) => {
    const message = text.trim()
    if (!message || loading) return
    const history = messages.filter(m => !m.failed).map(({ role, content }) => ({ role, content }))
    setInput('')
    setMessages(m => [...m, { role: 'user', content: message }])
    setLoading(true)
    try {
      const res = await api.post('/chatbot/', { message, book_id: book?.id ?? null, conversation_history: history, spoiler_safe: spoilerSafe })
      setMessages(m => [...m, { role: 'assistant', content: res.data.response }])
    } catch (e) {
      setMessages(m => [...m, { role: 'assistant', content: errorText(e, 'No answer came back. Check your connection, then send your question again.'), failed: true }])
    } finally {
      setLoading(false)
    }
  }

  const ideas = book
    ? ['What is this book about?', 'What are its main themes?', 'Who would enjoy this?', 'What should I read after it?']
    : ['Recommend me a mystery novel', 'What are the best sci-fi books of all time?', 'What should I read after Dune?', 'Explain the themes of 1984']

  return (
    <div className="chat">
      <div className="row" style={{ padding: '18px 0 14px', borderBottom: '1px solid var(--line)' }}>
        <div className="grow">
          <h1 style={{ fontSize: '1.2rem' }}>Ask AI</h1>
          {book && <p className="small muted clamp-2">About <Link href={`/book/${book.id}`} className="text-link">{book.title}</Link></p>}
        </div>
        <button type="button" className="switch" role="switch" aria-checked={spoilerSafe} onClick={() => setSpoilerSafe(!spoilerSafe)}>No spoilers<i /></button>
      </div>

      <div className="chat-log" aria-live="polite">
        {messages.length === 0 && (
          <div style={{ margin: 'auto 0' }}>
            <h2 style={{ fontSize: 'clamp(1.5rem, 3.4vw, 2.1rem)', maxWidth: '18ch' }}>{book ? `What do you want to know about ${book.title}?` : 'What would you like to talk about?'}</h2>
            <div className="chips" style={{ marginTop: 24 }}>{ideas.map(s => <button key={s} type="button" className="chip" onClick={() => send(s)}>{s}</button>)}</div>
          </div>
        )}
        {messages.map((m, i) => <div key={i} dir="auto" className={m.role === 'user' ? 'msg-user' : 'msg-ai'}>{m.role === 'user' ? m.content : formatAnswer(m.content)}</div>)}
        {loading && <div className="dots" role="status" aria-label="Thinking"><i /><i /><i /></div>}
        <div ref={end} />
      </div>

      <form className="composer" onSubmit={e => { e.preventDefault(); send(input) }}>
        <input className="input" value={input} onChange={e => setInput(e.target.value)} placeholder="Ask about a book, author or theme" aria-label="Your question" maxLength={2000} />
        <button className="btn btn-primary" style={{ minHeight: 46 }} disabled={loading || !input.trim()} aria-label="Send"><SendHorizontal size={19} /></button>
      </form>
    </div>
  )
}

function ChatPage() {
  const id = useSearchParams().get('book')
  return <Chat key={id} bookId={id} />
}

export default function Page() {
  return <Suspense><ChatPage /></Suspense>
}
