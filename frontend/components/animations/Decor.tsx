/** Small decorative SVG shapes used across the hero and sections. All aria-hidden. */

type DecorProps = { className?: string; style?: React.CSSProperties };

export function Leaf({ className, style }: DecorProps) {
  return (
    <svg viewBox="0 0 40 64" className={className} style={style} aria-hidden="true" focusable="false">
      <path d="M20 62C8 50 2 36 6 20 9 9 15 3 20 1c5 2 11 8 14 19 4 16-2 30-14 42Z" fill="currentColor" />
      <path d="M20 60V10" stroke="#fff" strokeOpacity=".45" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function HeartOutline({ className, style }: DecorProps) {
  return (
    <svg viewBox="0 0 32 30" className={className} style={style} aria-hidden="true" focusable="false">
      <path
        d="M16 27C14 24.6 3 18.4 3 10.2 3 6 6.2 3 10 3c2.6 0 4.6 1.4 6 3.4C17.4 4.4 19.4 3 22 3c3.8 0 7 3 7 7.2 0 8.2-11 14.4-13 16.8Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Sparkle({ className, style }: DecorProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden="true" focusable="false">
      <path d="M12 1c.8 5.6 4.4 9.2 11 11-6.6 1.8-10.2 5.4-11 11-.8-5.6-4.4-9.2-11-11 6.6-1.8 10.2-5.4 11-11Z" fill="currentColor" />
    </svg>
  );
}

/** Hand-drawn underline stroke (the "pashe" line from DESIGN.md). */
export function Swash({ className, style }: DecorProps) {
  return (
    <svg viewBox="0 0 160 18" className={className} style={style} aria-hidden="true" focusable="false" preserveAspectRatio="none">
      <path d="M3 13C40 5 92 3 157 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <path d="M150 3l7 4-6 5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
