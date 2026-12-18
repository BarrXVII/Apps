const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export const IconToday = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" {...P}>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
  </svg>
);
export const IconCalendar = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" {...P}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="4" />
    <path d="M8 3v4M16 3v4M3.5 10h17" />
  </svg>
);
export const IconStats = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" {...P}>
    <path d="M5 20V12M12 20V5M19 20v-5" />
  </svg>
);
export const IconProfile = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" {...P}>
    <circle cx="12" cy="8.5" r="4" />
    <path d="M4.5 20.5c1.3-3.6 4.2-5.5 7.5-5.5s6.2 1.9 7.5 5.5" />
  </svg>
);
export const IconPlus = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" {...P} strokeWidth={2.5}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const IconChevron = ({ dir = 'right' }: { dir?: 'left' | 'right' | 'down' | 'up' }) => {
  const r = { right: 0, down: 90, left: 180, up: 270 }[dir];
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" {...P} style={{ transform: `rotate(${r}deg)` }}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
};
export const IconSparkle = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
    <path d="M12 2.5c.6 4.6 2.9 6.9 7.5 7.5-4.6.6-6.9 2.9-7.5 7.5-.6-4.6-2.9-6.9-7.5-7.5 4.6-.6 6.9-2.9 7.5-7.5Z" />
  </svg>
);
export const IconBell = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" {...P}>
    <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16ZM10 20.5a2 2 0 0 0 4 0" />
  </svg>
);
export const IconLock = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" {...P}>
    <rect x="4.5" y="10.5" width="15" height="10" rx="3" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
  </svg>
);

/** Forme decorative di sfondo. */
export const Blob = ({ className, color }: { className?: string; color: string }) => (
  <svg viewBox="0 0 200 200" className={className} aria-hidden>
    <path
      fill={color}
      d="M43.6-62.2C55.9-52.3 64.5-38.1 69.4-22.6 74.3-7.1 75.5 9.7 69.6 23.5 63.7 37.3 50.7 48.1 36.4 56.5 22.1 64.9 6.5 70.9-9.6 70.3-25.7 69.7-42.3 62.5-53.7 50.4-65.1 38.3-71.3 21.3-72.5 3.9-73.7-13.5-69.9-31.3-59.4-42.6-48.9-53.9-31.7-58.7-15.9-65.9-.1-73.1 14.3-82.7 27.4-80.3 40.5-77.9 31.3-72.1 43.6-62.2Z"
      transform="translate(100 100)"
    />
  </svg>
);

export const IconChecklist = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect x="4" y="3" width="16" height="18" rx="4" />
    <path d="M8 9l1.5 1.5L12 8M8 15l1.5 1.5L12 14M14.5 9.5H16M14.5 15.5H16" />
  </svg>
);

export const IconTimer = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <circle cx="12" cy="13" r="8" />
    <path d="M12 9v4l2.5 2M9.5 2.5h5" />
  </svg>
);

export const IconGame = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect x="2.5" y="7" width="19" height="11" rx="5.5" />
    <path d="M7.5 10.5v4M5.5 12.5h4" />
    <circle cx="15.5" cy="11.5" r=".8" fill="currentColor" />
    <circle cx="17.8" cy="13.8" r=".8" fill="currentColor" />
  </svg>
);
