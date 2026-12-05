type BrandMarkProps = {
  className?: string
}

export function BrandMark({ className = 'h-6 w-6' }: BrandMarkProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="9" height="9" rx="1.8" fill="currentColor" />
      <rect x="13" y="2" width="9" height="9" rx="1.8" fill="currentColor" opacity="0.55" />
      <rect x="2" y="13" width="9" height="9" rx="1.8" fill="currentColor" opacity="0.55" />
      <rect x="13" y="13" width="9" height="9" rx="1.8" fill="currentColor" />
    </svg>
  )
}
