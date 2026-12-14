export function BrandMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="EstiBuild Logo"
    >
      <title>EstiBuild Logo</title>
      <rect
        x="1.5"
        y="1.5"
        width="33"
        height="33"
        rx="6"
        stroke="currentColor"
        strokeWidth="1.5"
        opacity="0.22"
      />
      <path
        d="M9 26V13.5L18 8.5L27 13.5V26"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="square"
      />
      <path
        d="M14 26V17.5H22V26"
        stroke="var(--color-accent)"
        strokeWidth="1.8"
        strokeLinecap="square"
      />
      <path
        d="M7 26H29"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M18 8.5V13.5"
        stroke="var(--color-accent)"
        strokeWidth="1.4"
        strokeDasharray="2 2"
      />
    </svg>
  );
}
