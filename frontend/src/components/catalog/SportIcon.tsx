type SportIconProps = {
  nome: string
  className?: string
}

export function SportIcon({ nome, className = 'h-6 w-6' }: SportIconProps) {
  const chave = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

  const comum = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true,
    focusable: false,
  }

  if (chave.includes('tenis'))
    return (
      <svg {...comum}>
        <circle cx="12" cy="12" r="9" />
        <path d="M4.6 5.8c3.8 2.6 3.8 9.8 0 12.4M19.4 5.8c-3.8 2.6-3.8 9.8 0 12.4" />
      </svg>
    )

  if (chave.includes('padel'))
    return (
      <svg {...comum}>
        <ellipse cx="12" cy="8.5" rx="5.8" ry="6.5" />
        <path d="M12 15v6" />
        <path d="M9.4 6h5.2M9.4 8.5h5.2M9.4 11h5.2" />
      </svg>
    )

  if (chave.includes('futebol'))
    return (
      <svg {...comum}>
        <circle cx="12" cy="12" r="9" />
        <path d="m12 8 3.8-1.4M12 8 8.2 6.6M12 8v4.1M15.8 6.6l-.4 4M8.2 6.6l.4 4M12 12.1l3.4 2.4M12 12.1l-3.4 2.4M15.4 14.5l-.5 3.6M8.6 14.5l.5 3.6" />
      </svg>
    )

  if (chave.includes('basquete'))
    return (
      <svg {...comum}>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3v18M5.7 5.7c3.4 3 3.4 9.6 0 12.6M18.3 5.7c-3.4 3-3.4 9.6 0 12.6" />
      </svg>
    )

  if (chave.includes('volei'))
    return (
      <svg {...comum}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 3c-1.9 3.1-1.9 6.7 0 9.6M21 11.7c-3.5 1.2-6.4 3.9-7.3 7.8M3 11.7c3.5 1.2 6.4 3.9 7.3 7.8" />
      </svg>
    )

  return (
    <svg {...comum}>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="M12 4v16" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  )
}
