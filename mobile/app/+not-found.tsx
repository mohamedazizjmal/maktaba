import { useRouter } from 'expo-router'
import { Button, Empty, Screen } from '../components/ui'

export default function NotFound() {
  const router = useRouter()
  return <Screen center><Empty title="This page isn't here" action={<Button primary onPress={() => router.replace('/')}>Go to the start</Button>}>The link may be wrong or out of date.</Empty></Screen>
}
