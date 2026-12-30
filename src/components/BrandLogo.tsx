interface BrandLogoProps {
  className?: string;
  strokeWidth?: number;
}

export function BrandLogo({
  className = "h-6 w-6",
  strokeWidth = 4.4,
}: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="2gether logo"
    >
      {/* Left half of the heart (Partner A - Pink) */}
      <path
        d="M 29.5 21 C 25 11, 10 11, 10 25 C 10 38, 21 47, 29.5 52"
        stroke="#f06299"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Right half of the heart forming the digit 2 (Partner B - Turquoise) */}
      <path
        d="M 34.5 21 C 39 11, 54 11, 54 25 C 54 38, 43 47, 34.5 52 L 55 52"
        stroke="#4dc4f7"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
