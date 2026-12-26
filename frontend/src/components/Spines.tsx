import { CLOTHS } from '@/lib/books'

/** A goal as a shelf: one spine per book, filled once it is read. */
export default function Spines({ goal, read }: { goal: number; read: number }) {
  const width = goal <= 12 ? 44 : goal <= 30 ? 28 : 16
  return (
    <div className="spines" role="img" aria-label={`${read} of ${goal} books read`}>
      {Array.from({ length: goal }, (_, i) => (
        <span key={i} className={i < read ? 'spine on' : 'spine'}>
          <i style={{ width, height: 66 + ((i * 17) % 34), ['--c' as string]: CLOTHS[(i * 3) % CLOTHS.length] }} />
        </span>
      ))}
    </div>
  )
}
