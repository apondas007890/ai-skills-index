export function SkillAtlasLogo({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#0F172A" />
      <rect
        x="0.75"
        y="0.75"
        width="30.5"
        height="30.5"
        rx="7.25"
        stroke="#334155"
        strokeOpacity="0.75"
        strokeWidth="1.5"
      />
      {/* Precision Atlas Diamond-Pin */}
      <path
        d="M16 4.75L24.5 13.25L16 27.25L7.5 13.25L16 4.75Z"
        stroke="#F8FAFC"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      {/* Illuminated 4-Point AI Spark */}
      <path
        d="M16 8.5L17.4 12.1L21 13.5L17.4 14.9L16 18.5L14.6 14.9L11 13.5L14.6 12.1L16 8.5Z"
        fill="#3B82F6"
      />
      {/* Warm Atlas Gold Core */}
      <circle cx="16" cy="13.5" r="1.35" fill="#F59E0B" />
    </svg>
  );
}
