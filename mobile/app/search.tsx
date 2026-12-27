import { useEffect, useState } from 'react'
import { TextInput, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { ResultRow } from '../components/Shelf'
import { Button, Chips, Empty, IconButton, Loading, S, Screen, T } from '../components/ui'
import { SearchBook, searchBooks } from '../lib/books'
import { C } from '../lib/theme'

const GENRES = ['Fantasy', 'Science fiction', 'Mystery', 'Romance', 'Self-help', 'History', 'Biography']
const STEP = 15
const MAX = 50 // the API's limit

function Results({ query }: { query: string }) {
  const [limit, setLimit] = useState(STEP)
  const [state, setState] = useState<{ books: SearchBook[]; loaded: number; failed?: boolean }>({ books: [], loaded: 0 })
  const loading = state.loaded !== limit
  useEffect(() => {
    let live = true
    searchBooks(query, limit)
      .then(books => { if (live) setState({ books, loaded: limit }) })
      .catch(() => { if (live) setState(s => ({ books: s.books, loaded: limit, failed: true })) })
    return () => { live = false }
  }, [query, limit])

  if (!loading && state.books.length === 0) return state.failed
    ? <Empty title="Search is not responding">Open Library may be busy. Wait a moment, then search again.</Empty>
    : <Empty title="No books found">Check the spelling, or try the author’s name instead.</Empty>
  return (
    <>
      {state.books.map(b => <ResultRow key={b.open_library_id} book={b} />)}
      {loading ? <Loading /> : state.books.length >= limit && limit < MAX && <Button style={{ marginTop: 24 }} onPress={() => setLimit(Math.min(MAX, limit + STEP))}>Show more books</Button>}
    </>
  )
}

export default function Search() {
  const router = useRouter()
  const q = (useLocalSearchParams<{ q?: string }>().q ?? '').trim()
  const [text, setText] = useState(q)
  const go = (value: string) => { setText(value); router.setParams({ q: value.trim() }) }
  return (
    <Screen>
      <View style={[S.row, { gap: 6, marginBottom: 16 }]}>
        <TextInput aria-label="Search by title, author or subject" placeholder="Title, author or subject" placeholderTextColor="#8587A0" selectionColor={C.purple} value={text} onChangeText={setText} onSubmitEditing={() => go(text)} returnKeyType="search" autoFocus={!q} autoCorrect={false} style={[S.input, { flex: 1 }]} />
        <IconButton name="search" label="Search" onPress={() => go(text)} />
      </View>
      <Chips items={GENRES.map(g => ({ value: g, label: g }))} value={GENRES.find(g => g.toLowerCase() === q.toLowerCase())} onPress={go} />
      <T kind="h2" style={{ marginTop: 26 }}>{q ? `Results for “${q}”` : 'Popular fiction'}</T>
      <Results key={q} query={q || 'bestseller fiction'} />
    </Screen>
  )
}
