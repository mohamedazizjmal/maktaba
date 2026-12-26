// [letter, left %, size px, seconds to rise, seconds already risen, sideways drift px, resting height vh]
const LETTERS: [string, number, number, number, number, number, number][] = [
  ['م', 4, 46, 46, 6, 40, 72], ['a', 11, 24, 58, 41, -30, 24], ['ك', 18, 34, 52, 24, 35, 50],
  ['k', 26, 28, 64, 12, 25, 84], ['ت', 33, 52, 49, 36, -45, 14], ['ق', 41, 26, 61, 52, 30, 62],
  ['ب', 48, 38, 55, 17, -25, 36], ['m', 55, 22, 50, 30, 40, 90], ['ة', 62, 44, 60, 3, -35, 20],
  ['t', 69, 26, 47, 21, 30, 56], ['ر', 76, 36, 57, 46, -40, 78], ['b', 83, 30, 53, 10, 25, 32],
  ['أ', 90, 48, 62, 33, -30, 66], ['س', 96, 28, 48, 39, -45, 8],
]

/** The moving background behind every page: lamplight, and letters rising through it like dust. */
export default function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <i className="lamp lamp-1" /><i className="lamp lamp-2" /><i className="lamp lamp-3" />
      {LETTERS.map(([letter, left, size, time, risen, drift, rest]) => (
        <span key={letter} className="mote" style={{ left: `${left}%`, fontSize: size, animationDuration: `${time}s`, animationDelay: `-${risen}s`, ['--drift' as string]: `${drift}px`, ['--rest' as string]: `${rest}vh` }}>{letter}</span>
      ))}
    </div>
  )
}
