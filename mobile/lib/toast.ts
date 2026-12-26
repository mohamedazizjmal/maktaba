import { create } from 'zustand'

type Kind = 'good' | 'bad'
export const useToast = create<{ message: string | null; kind: Kind }>(() => ({ message: null, kind: 'good' }))

let timer: ReturnType<typeof setTimeout> | undefined
export function toast(message: string, kind: Kind = 'good') {
  clearTimeout(timer)
  useToast.setState({ message, kind })
  timer = setTimeout(() => useToast.setState({ message: null }), 3200)
}
