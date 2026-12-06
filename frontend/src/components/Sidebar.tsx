import { useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react'
import Avatar from 'boring-avatars'
import { perfilLabel, type UserSession } from '../lib/auth'
import { BrandMark } from './BrandMark'

const MOBILE_QUERY = '(max-width: 900px)'

function subscribeToViewport(onChange: () => void) {
  const query = window.matchMedia(MOBILE_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function useIsMobile() {
  return useSyncExternalStore(
    subscribeToViewport,
    () => window.matchMedia(MOBILE_QUERY).matches,
    () => false,
  )
}

type IconProps = { className?: string }

export function CourtIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className={className} aria-hidden="true" focusable="false">
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="M12 4v16" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M3 9h4M3 15h4M17 9h4M17 15h4" />
    </svg>
  )
}

export function HomeIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" focusable="false">
      <path d="M3 11.5 12 4l9 7.5" />
      <path d="M5.5 10.5V20h13v-9.5" />
      <path d="M9.5 20v-5.5h5V20" />
    </svg>
  )
}

export function CalendarIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" focusable="false">
      <rect x="3" y="4.5" width="18" height="16.5" rx="2.5" />
      <path d="M8 2.5v4M16 2.5v4M3 9.5h18" />
      <path d="m9 15 2 2 4-4" />
    </svg>
  )
}

export function MenuIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden="true" focusable="false">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  )
}

function ChevronIcon({ direction, className = 'h-4 w-4' }: { direction: 'left' | 'right'; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" focusable="false">
      <path d={direction === 'left' ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
    </svg>
  )
}

function LogOutIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" focusable="false">
      <path d="M9 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
      <path d="M16 17l5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  )
}

function CloseIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden="true" focusable="false">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

export function MenuButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Abrir menu de navegação"
      className="hidden h-11 w-11 flex-none place-items-center rounded-lg border border-outline-variant bg-surface-lowest text-tertiary transition hover:border-primary hover:text-primary max-900:grid"
    >
      <MenuIcon />
    </button>
  )
}

export type SidebarItem = {
  label: string
  href: string
  icon: ReactNode
  current?: boolean
  badge?: number
  badgeLabel?: string
  onClick?: () => void
}

const avatarColors = ['#1d5d00', '#246d00', '#f3e08f', '#9cf973', '#70621f']

export function MobileBottomNav({
  items,
  user,
  onOpenAccount,
}: {
  items: SidebarItem[]
  user: UserSession
  onOpenAccount: () => void
}) {
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-[4] hidden border-t border-surface-high bg-surface-lowest pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(13,26,7,0.06)] max-900:block"
    >
      <ul className="m-0 flex list-none items-stretch gap-1 p-1.5">
        {items.map((item) => {
          const temBadge = typeof item.badge === 'number' && item.badge > 0
          return (
            <li key={item.href} className="min-w-0 flex-1">
              <a
                href={item.href}
                onClick={(event) => {
                  if (item.onClick) {
                    event.preventDefault()
                    item.onClick()
                  }
                }}
                aria-current={item.current ? 'page' : undefined}
                aria-label={
                  temBadge
                    ? `${item.label}, ${item.badgeLabel ?? `${item.badge}`}`
                    : undefined
                }
                className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-lg px-2 text-[11px] font-semibold transition ${
                  item.current
                    ? 'bg-primary/10 text-primary'
                    : 'text-on-surface-variant hover:bg-surface-low hover:text-primary'
                }`}
              >
                <span className="relative grid h-6 w-6 place-items-center">
                  <span className="grid h-5 w-5 place-items-center" aria-hidden="true">
                    {item.icon}
                  </span>
                  {temBadge && (
                    <span
                      className="absolute -right-2 -top-1.5 grid min-w-[16px] place-items-center rounded-full bg-secondary-container px-1 text-[10px] font-bold leading-4 text-on-secondary-container"
                      aria-hidden="true"
                    >
                      {item.badge! > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </span>
                <span className="w-full truncate text-center">{item.label}</span>
              </a>
            </li>
          )
        })}
        <li className="flex-none">
          <button
            type="button"
            onClick={onOpenAccount}
            aria-label="Abrir menu da conta"
            className="flex min-h-[52px] w-[68px] flex-col items-center justify-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-on-surface-variant transition hover:bg-surface-low hover:text-primary"
          >
            <span className="grid h-6 w-6 place-items-center" aria-hidden="true">
              <Avatar name={user.nome} size={24} variant="beam" colors={avatarColors} />
            </span>
            <span className="truncate">Conta</span>
          </button>
        </li>
      </ul>
    </nav>
  )
}

type SidebarProps = {
  user: UserSession
  subtitle: string
  items: SidebarItem[]
  collapsed: boolean
  onToggleCollapsed: () => void
  mobileOpen: boolean
  onCloseMobile: () => void
  onLogout: () => void
}

export function Sidebar({
  user,
  subtitle,
  items,
  collapsed,
  onToggleCollapsed,
  mobileOpen,
  onCloseMobile,
  onLogout,
}: SidebarProps) {
  const compact = collapsed && !mobileOpen
  const isMobile = useIsMobile()
  const drawerOpen = isMobile && mobileOpen
  const asideRef = useRef<HTMLElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!drawerOpen) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus()
    }
  }, [drawerOpen])

  useEffect(() => {
    if (!drawerOpen) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobile()
        return
      }
      if (event.key !== 'Tab' || !asideRef.current) return
      const focusable = asideRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [drawerOpen, onCloseMobile])

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[25] hidden bg-inverse-surface/50 backdrop-blur-[2px] max-900:block"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        ref={asideRef}
        aria-label="Painel de navegação"
        aria-hidden={isMobile && !mobileOpen ? true : undefined}
        inert={isMobile && !mobileOpen}
        className={`fixed inset-y-0 left-0 z-[30] flex flex-col overflow-y-auto bg-primary-dark px-3 pb-4 pt-5 text-on-primary shadow-ambient transition-[width,transform] duration-200 max-900:w-[288px] max-900:max-w-[85vw] max-900:shadow-modal ${
          compact ? 'w-[84px]' : 'w-[260px]'
        } ${mobileOpen ? 'max-900:translate-x-0' : 'max-900:-translate-x-full'}`}
      >
        <div className={`flex items-center gap-2 ${compact ? 'flex-col' : ''}`}>
          <a
            href="#conteudo"
            onClick={onCloseMobile}
            aria-label="MultiCourts — ir para o conteúdo principal"
            className={`flex min-w-0 flex-1 items-center gap-3 rounded-lg px-1.5 py-1 font-display text-[20px] font-bold leading-[1.15] tracking-[-0.02em] text-on-primary ${
              compact ? 'justify-center' : ''
            }`}
          >
            <span className="grid h-11 w-11 flex-none place-items-center text-on-primary">
              <BrandMark className="h-7 w-7" />
            </span>
            {!compact && (
              <span className="grid min-w-0 gap-0.5">
                <span className="truncate">
                  Multi<span className="font-medium text-on-primary/90">Courts</span>
                </span>
                <small className="truncate font-sans text-[12px] font-medium leading-tight text-on-primary/85">{subtitle}</small>
              </span>
            )}
          </a>
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
            title={collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
            className="grid h-9 w-9 flex-none place-items-center rounded-lg text-on-primary/85 transition hover:bg-on-primary/15 hover:text-on-primary max-900:hidden"
          >
            <ChevronIcon direction={collapsed ? 'right' : 'left'} className="h-5 w-5" />
          </button>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onCloseMobile}
            aria-label="Fechar menu de navegação"
            className="hidden h-9 w-9 flex-none place-items-center rounded-lg text-on-primary/85 transition hover:bg-on-primary/15 hover:text-on-primary max-900:grid"
          >
            <CloseIcon />
          </button>
        </div>

        <nav aria-label="Principal" className="mt-6 flex flex-col gap-1">
          {items.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(event) => {
                if (item.onClick) {
                  event.preventDefault()
                  item.onClick()
                }
                onCloseMobile()
              }}
              aria-current={item.current ? 'page' : undefined}
              aria-label={compact ? item.label : undefined}
              title={compact ? item.label : undefined}
              className={`flex min-h-[44px] items-center gap-3 rounded-lg text-[14px] font-semibold text-on-primary transition hover:bg-on-primary/10 focus-visible:bg-on-primary/10 ${
                item.current ? 'bg-on-primary/15' : ''
              } ${compact ? 'justify-center px-0' : 'px-3'}`}
            >
              <span className="grid h-5 w-5 flex-none place-items-center" aria-hidden="true">
                {item.icon}
              </span>
              {!compact && <span className="truncate">{item.label}</span>}
              {!compact && typeof item.badge === 'number' && (
                <span
                  className="ml-auto rounded-full bg-secondary-container px-2 py-0.5 text-[12px] font-bold leading-5 text-on-secondary-container"
                  title={item.badgeLabel ?? `${item.badge}`}
                  aria-label={item.badgeLabel ?? `${item.badge}`}
                >
                  {item.badge}
                </span>
              )}
            </a>
          ))}
        </nav>

        <div className="mt-auto flex flex-col gap-2 pt-4">
          <div className={`flex items-center gap-3 border-t border-on-primary/20 px-1 pt-3 ${compact ? 'flex-col' : ''}`}>
            <span className="flex-none" aria-hidden="true">
              <Avatar
                name={user.nome}
                size={40}
                variant="beam"
                colors={avatarColors}
              />
            </span>
            {!compact && (
              <div className="grid min-w-0 gap-0.5 text-[12px]">
                <strong className="truncate text-on-primary">{user.nome}</strong>
                <span className="truncate text-on-primary/85">{perfilLabel[user.perfil]}</span>
              </div>
            )}
            <button
              type="button"
              onClick={onLogout}
              aria-label="Encerrar sessão"
              title="Encerrar sessão"
              className={`inline-flex h-7 flex-none items-center justify-center gap-1 rounded-md text-[11px] font-semibold text-on-primary/85 transition hover:bg-on-primary/15 hover:text-on-primary ${
                compact ? 'w-7 px-0' : 'ml-auto px-1.5'
              }`}
            >
              <LogOutIcon className="h-3.5 w-3.5" />
              {!compact && <span>Sair</span>}
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
