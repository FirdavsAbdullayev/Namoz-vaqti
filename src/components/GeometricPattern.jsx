export function BrandLogo({ className = 'w-10 h-10' }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="48" height="48" rx="14" className="fill-emerald-900" />
      {/* Subtle 8-point Islamic star frame */}
      <path
        d="M24 6L28.5 13.5L37 13L34.5 21.5L42 24L34.5 26.5L37 35L28.5 34.5L24 42L19.5 34.5L11 35L13.5 26.5L6 24L13.5 21.5L11 13L19.5 13.5L24 6Z"
        className="stroke-emerald-400/30"
        strokeWidth="1.2"
      />
      {/* Crescent moon */}
      <path
        d="M27.8 14.5C22.4 14.5 18 18.9 18 24.3C18 29.7 22.4 34.1 27.8 34.1C29.4 34.1 30.9 33.7 32.2 33C29.7 32.7 27.6 31.3 26.4 29.2C25.2 27.1 25.1 24.5 26.1 22.3C27.1 20.1 29.2 18.6 31.6 18.2C30.4 15.9 29.2 14.5 27.8 14.5Z"
        className="fill-emerald-300"
      />
      <circle cx="31.5" cy="24.3" r="1.6" className="fill-emerald-200" />
    </svg>
  );
}

export function IslamicPatternOverlay({ className = '' }) {
  return (
    <svg
      className={className}
      width="100%"
      height="100%"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="islamic-star-grid"
          width="64"
          height="64"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M32 4L38 18L52 12L46 26L60 32L46 38L52 52L38 46L32 60L26 46L12 52L18 38L4 32L18 26L12 12L26 18Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.8"
          />
          <circle cx="32" cy="32" r="5" fill="none" stroke="currentColor" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#islamic-star-grid)" />
    </svg>
  );
}
