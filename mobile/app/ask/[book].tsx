import { useLocalSearchParams } from 'expo-router'
import AskAI from '../../components/AskAI'

export default function AskAboutBook() {
  const { book } = useLocalSearchParams<{ book: string }>()
  return <AskAI key={book} bookId={book} />
}
