import { useCallback, useEffect, useState } from 'react'
import type { UserSession } from '../lib/auth'
import { request } from '../lib/api'
import type { Court, Reservation, Sport } from '../types/models'
import { CalendarIcon, CourtIcon, MobileBottomNav, Sidebar } from '../components/Sidebar'
import { useSidebar } from '../hooks/useSidebar'
import { OwnerReservations } from './OwnerReservations'
import { OwnerCourts, type Notice } from './owner/OwnerCourts'

type OwnerPanelProps = {
  user: UserSession
  onLogout: () => void
}

export function OwnerPanel({ user, onLogout }: OwnerPanelProps) {
  const [section, setSection] = useState<'quadras' | 'reservas'>('quadras')
  const [courts, setCourts] = useState<Court[]>([])
  const [sports, setSports] = useState<Sport[]>([])
  const [pendingReservationsCount, setPendingReservationsCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [summaryLoaded, setSummaryLoaded] = useState(false)
  const [staleError, setStaleError] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const nav = useSidebar()

  const refresh = useCallback(
    async (quiet = false) => {
      if (user.perfil !== 'PROPRIETARIO') return
      setLoading(true)
      setStaleError(null)
      try {
        const [items, catalog, pendingReservas] = await Promise.all([
          request<Court[]>(`/api/quadras?proprietarioId=${user.id}`),
          request<Sport[]>('/api/quadras/esportes'),
          request<Reservation[]>(
            `/api/reservas?proprietarioId=${user.id}&status=AGUARDANDO_CONFIRMACAO`,
          ),
        ])
        setCourts(items)
        setSports(catalog)
        setPendingReservationsCount(pendingReservas.length)
        setSummaryLoaded(true)
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Não foi possível carregar os dados'
        if (quiet) setStaleError(message)
        else setNotice({ text: message, kind: 'error' })
      } finally {
        setLoading(false)
      }
    },
    [user],
  )
  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    const applyHash = () =>
      setSection(window.location.hash === '#reservas' ? 'reservas' : 'quadras')
    applyHash()
    window.addEventListener('popstate', applyHash)
    window.addEventListener('hashchange', applyHash)
    return () => {
      window.removeEventListener('popstate', applyHash)
      window.removeEventListener('hashchange', applyHash)
    }
  }, [])

  function goToSection(next: 'quadras' | 'reservas') {
    setSection(next)
    window.history.pushState(null, '', next === 'reservas' ? '#reservas' : '#quadras')
  }

  const navItems = [
    {
      label: 'Minhas quadras',
      href: '#quadras',
      icon: <CourtIcon />,
      current: section === 'quadras',
      badge: courts.length,
      badgeLabel: `${courts.length} quadras cadastradas`,
      onClick: () => goToSection('quadras'),
    },
    {
      label: 'Gestão de reservas',
      href: '#reservas',
      icon: <CalendarIcon />,
      current: section === 'reservas',
      badge: pendingReservationsCount,
      badgeLabel: `${pendingReservationsCount} ${
        pendingReservationsCount === 1
          ? 'reserva aguardando confirmação'
          : 'reservas aguardando confirmação'
      }`,
      onClick: () => goToSection('reservas'),
    },
  ]

  return (
    <div className="flex min-h-screen bg-surface text-on-surface">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-surface-lowest focus:px-4 focus:py-3 focus:text-[14px] focus:font-semibold focus:text-primary focus:shadow-modal"
      >
        Pular para o conteúdo
      </a>
      <Sidebar
        user={user}
        subtitle="Painel do proprietário"
        items={navItems}
        collapsed={nav.collapsed}
        onToggleCollapsed={nav.toggleCollapsed}
        mobileOpen={nav.mobileOpen}
        onCloseMobile={nav.closeMobile}
        onLogout={onLogout}
      />
      <main
        className={`min-h-screen bg-surface transition-[margin] duration-200 ${
          nav.collapsed ? 'ml-[84px] w-[calc(100%-84px)]' : 'ml-[260px] w-[calc(100%-260px)]'
        } max-900:ml-0 max-900:w-full max-900:pb-[72px]`}
        id="conteudo"
      >
        {section === 'reservas' ? (
          <OwnerReservations
            user={user}
            courts={courts}
            onPendingCountChange={setPendingReservationsCount}
          />
        ) : (
          <OwnerCourts
            ownerId={user.id}
            courts={courts}
            sports={sports}
            loading={loading}
            summaryLoaded={summaryLoaded}
            staleError={staleError}
            notice={notice}
            onNoticeChange={setNotice}
            onRefresh={refresh}
          />
        )}
      </main>
      <MobileBottomNav items={navItems} user={user} onOpenAccount={nav.openMobile} />
    </div>
  )
}
