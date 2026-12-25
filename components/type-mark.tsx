/** One survey symbol per place type, shared by the list, the map and the profile. Drawn on a 16 by 16 grid. */
const PATHS: Record<string, string> = {
  Peak: "M8 2 14.5 13.5h-13z",
  Valley: "M1.5 3 8 13.5 14.5 3h-3.6L8 7.8 5.1 3z",
  Village: "M3 3h10v10H3z",
  "Archaeological Site": "M8 1.5 14.5 8 8 14.5 1.5 8z",
  Lake: "M8 3.5c3.6 0 6.5 2 6.5 4.5s-2.9 4.5-6.5 4.5S1.5 10.5 1.5 8 4.4 3.5 8 3.5z",
  Pass: "M1.5 3h3v7h7V3h3v10h-13z",
}

export function typePath(type: string) {
  return PATHS[type] ?? PATHS.Village
}

export function TypeMark({ type, className = "size-4" }: { type: string; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={`shrink-0 fill-current ${className}`}>
      <path d={typePath(type)} />
    </svg>
  )
}
