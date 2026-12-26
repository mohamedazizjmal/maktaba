'use client'
import { useEffect, useState } from 'react'
import { wakeServer } from '@/lib/api'

export default function WakeServer() {
  useEffect(wakeServer, [])
  return null
}

/** Explains a long wait instead of leaving people with a stuck button. */
export function SlowNote({ busy }: { busy: boolean }) {
  return busy ? <Note /> : null
}

function Note() {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 4000)
    return () => clearTimeout(t)
  }, [])
  return slow ? <p className="small muted" role="status" style={{ marginTop: 14 }}>The server is waking up. The first visit can take up to a minute.</p> : null
}
