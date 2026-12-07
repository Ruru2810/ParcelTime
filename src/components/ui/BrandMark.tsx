export function BrandMark({ dark = false }: { dark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="20"
          height="20"
          rx="5"
          fill={dark ? '#FFFFFF' : '#101828'}
        />
        <path
          d="M7.5 12.25L12 7.75L16.5 12.25"
          stroke={dark ? '#101828' : '#FFFFFF'}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 8.25V16.25"
          stroke={dark ? '#2563EB' : '#60A5FA'}
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`font-display text-[17px] font-semibold tracking-tight ${
          dark ? 'text-white' : 'text-[#101828]'
        }`}
      >
        ParcelTime
      </span>
    </span>
  );
}
