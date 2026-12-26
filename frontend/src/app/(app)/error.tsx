'use client'
import { useEffect } from 'react'
import { Empty } from '@/components/ui'

export default function PageError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  useEffect(() => { console.error(error) }, [error])
  return (
    <div className="page">
      <Empty title="This page stopped working" action={<button type="button" className="btn btn-primary" onClick={() => unstable_retry()}>Try again</button>}>Your books and reviews are safe. Load the page again to carry on.</Empty>
    </div>
  )
}
