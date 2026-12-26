import { Cover } from './ui'

// Real covers from Open Library: [cover id, title]
const ROWS: [number, string][][] = [
  [[11481354, 'Dune'], [14816592, 'بين القصرين'], [8739376, 'Circe'], [10618463, 'The Left Hand of Darkness'], [7414780, 'The Alchemist'], [283860, 'Neuromancer'], [12816943, 'Things Fall Apart']],
  [[12627383, 'One Hundred Years of Solitude'], [692835, 'Season of Migration to the North'], [11200092, 'Project Hail Mary'], [8261367, 'Beloved'], [12356249, 'Frankenstein'], [8634250, 'Sapiens'], [14627509, 'The Hobbit']],
  [[9267242, '1984'], [11480483, 'The Name of the Wind'], [418324, 'The Prophet'], [12646537, 'The Hunger Games'], [14348537, 'Pride and Prejudice'], [9411873, 'Crime and Punishment'], [11481354, 'Dune']],
]

/** Decorative wall of covers, so it is hidden from screen readers. Each row holds four copies so it can slide without an end. */
export default function Bookcase() {
  return (
    <div className="bookcase" aria-hidden="true">
      {ROWS.map((row, i) => (
        <div className="shelf case-row" key={i}>
          <div className="shelf-track">
            {[...row, ...row, ...row, ...row].map(([id, title], n) => (
              <div className="shelf-item" key={n}>
                <div className="shelf-slot"><Cover src={`https://covers.openlibrary.org/b/id/${id}-M.jpg`} title={title} /></div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
