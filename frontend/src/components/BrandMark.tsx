type BrandMarkProps = {
  className?: string
}

export function BrandMark({ className = 'h-6 w-6' }: BrandMarkProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3 19V6h18v13"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M7.5 6v13M12 6v13M16.5 6v13" stroke="currentColor" strokeWidth="1.1" opacity="0.55" />
      <path d="M3 10.3h18M3 14.6h18" stroke="currentColor" strokeWidth="1.1" opacity="0.55" />
    </svg>
  )
}
