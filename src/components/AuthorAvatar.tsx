// Illustrated author avatar — a self-contained inline SVG, no external image.
// Used for the author byline, author card and footer.
export function AuthorAvatar({ size = 56, label = 'মো: ইসতিয়াক ইসলাম' }: { size?: number; label?: string }) {
  return (
    <span
      className="author-avatar"
      role="img"
      aria-label={label}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true">
        <defs>
          <linearGradient id="av-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#C2410C" />
            <stop offset="100%" stopColor="#5B6B2F" />
          </linearGradient>
          <linearGradient id="av-shirt" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#EA580C" />
            <stop offset="100%" stopColor="#C2410C" />
          </linearGradient>
        </defs>
        <rect width="120" height="120" rx="60" fill="url(#av-bg)" />
        <circle cx="60" cy="26" r="14" fill="#fde68a" opacity="0.35" />
        <circle cx="102" cy="88" r="18" fill="#ffffff" opacity="0.12" />
        <circle cx="14" cy="96" r="10" fill="#ffffff" opacity="0.12" />
        {/* shoulders / shirt */}
        <path d="M22 120c2-22 18-32 38-32s36 10 38 32z" fill="url(#av-shirt)" />
        <path d="M52 90l8 10 8-10-8-4z" fill="#fff7ed" />
        {/* neck + head */}
        <rect x="52" y="72" width="16" height="18" rx="7" fill="#e8b48a" />
        <circle cx="60" cy="56" r="24" fill="#f2c19b" />
        {/* hair */}
        <path
          d="M36 54c-1-14 9-26 24-26s25 12 24 26c-2-8-6-12-10-13 1 4 0 7-1 9-3-6-8-9-13-9s-11 3-14 9c-1-2-2-5-1-9-4 1-8 5-9 13z"
          fill="#1e293b"
        />
        {/* glasses */}
        <g stroke="#0f172a" strokeWidth="2.5" fill="rgba(255,255,255,0.25)">
          <circle cx="50" cy="56" r="8" />
          <circle cx="70" cy="56" r="8" />
          <path d="M58 56h4M42 55l-6-2M78 55l6-2" fill="none" />
        </g>
        {/* smile */}
        <path d="M53 70q7 6 14 0" stroke="#7c4a1e" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        {/* laptop hint */}
        <rect x="30" y="104" width="60" height="8" rx="3" fill="#0f172a" opacity="0.85" />
      </svg>
    </span>
  )
}
