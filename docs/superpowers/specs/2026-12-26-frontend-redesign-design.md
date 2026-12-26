# Frontend redesign

**Why:** Maktaba should feel like a real product that can be shown to people.

**Goals:** one consistent, distinctive look on every web page; same indigo/purple/pink-on-dark palette; every existing feature kept.
**Non-goals:** backend, accounts, data and mobile app changes.
**Anti-goals:** losing a feature; gradients and glass boxes everywhere; emoji as icons; invented content or claims.

## Approaches
1. *Restyle in place:* safest, but still feels like the same app.
2. *Rearrange and restyle (picked):* shared shell plus rebuilt page layouts. Things move, but the improvement is much larger.

## Design
- **Colour:** ground #0D0B1E / #0D0D1A, raised #1A1A2E, indigo #6366F1, purple #A855F7, pink #EC4899, light accents #818CF8 / #C084FC / #F472B6. Status colours unchanged. The gradient is reserved for primary buttons and progress; book covers supply the rest of the colour.
- **Navigation:** the same sidebar on every signed-in page, a bottom bar on phones.
- **Signature:** covers stand on a softly lit shelf (landing, Home, Library).
- **Landing:** wall of real covers, short headline, accurate copy.
- **Home:** search, continue reading with progress, picks, genre shelves.
- **Book:** large cover with a glow, shelf and progress controls beside it.
- **Type:** a distinctive heading face that also covers Arabic (مكتبة), plus a quiet body face.
- **Icons:** lucide-react (already installed).
- **Basics:** phone layouts, contrast, keyboard focus, reduced motion, loading and empty states.

## Builder's calls
- Shared CSS in globals.css plus small shared components, replacing per-page inline styles.
- Work on the `frontend-redesign` branch; nothing reaches the live site until merged.
