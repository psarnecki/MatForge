import type { MaterialSource } from '../../types'

// Plain marks for the kind of site, the source name beside them says which one
const marks = {
  // Play button
  YouTube: (
    <>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M6.5 5.5v5l4-2.5z" fill="currentColor" />
    </>
  ),
  // Camera
  Instagram: (
    <>
      <rect x="1.75" y="4.25" width="12.5" height="9" rx="1.5" />
      <path d="M5.5 4.25l1-1.75h3l1 1.75" />
      <circle cx="8" cy="8.75" r="2.25" />
    </>
  ),
  // Music note
  TikTok: (
    <>
      <path d="M7 12V2.75l5.5-1v8" />
      <circle cx="5" cy="12" r="2" />
      <circle cx="10.5" cy="9.75" r="2" />
    </>
  ),
  // Two people
  Facebook: (
    <>
      <circle cx="6" cy="5.5" r="2.25" />
      <path d="M1.75 13.5c0-2.5 1.9-4.25 4.25-4.25s4.25 1.75 4.25 4.25" />
      <path d="M10.5 3.5a2.25 2.25 0 0 1 0 4.25M12 9.5c1.4.6 2.25 2 2.25 4" />
    </>
  ),
  // Globe
  Other: (
    <>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M1.75 8h12.5M8 1.75c-3.5 3.5-3.5 9 0 12.5M8 1.75c3.5 3.5 3.5 9 0 12.5" />
    </>
  ),
}

export function SourceIcon({ source }: { source: MaterialSource }) {
  return (
    <svg className="materials-source-icon" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      {marks[source]}
    </svg>
  )
}
