import { perfilLabel, type UserSession } from '../lib/auth'
import { HomeIcon, MenuButton, Sidebar } from '../components/Sidebar'
import { useSidebar } from '../hooks/useSidebar'

type ProfilePortalProps = {
  user: UserSession
  onLogout: () => void
}

const portalConfig = {
  ADMINISTRADOR: {
    panelSubtitle: 'PAINEL ADMINISTRATIVO',
    navItem: 'Visão geral',
    eyebrow: 'ADMINISTRAÇÃO',
    title: 'Área do Administrador',
    description: 'Você está autenticado como Administrador do sistema.',
    notice:
      'As funcionalidades administrativas específicas (como aprovação de proprietários e moderação de cadastros) pertencem a outros requisitos funcionais ainda não implementados neste mock.',
  },
  PRATICANTE: {
    panelSubtitle: 'ÁREA DO PRATICANTE',
    navItem: 'Início',
    eyebrow: 'PRATICANTE',
    title: 'Área do Praticante',
    description: 'Você está autenticado como Praticante na plataforma.',
    notice:
      'As funcionalidades específicas do praticante (como busca de quadras e realização de reservas) pertencem a outros requisitos funcionais ainda não implementados neste mock.',
  },
} as const

export function ProfilePortal({ user, onLogout }: ProfilePortalProps) {
  const config =
    user.perfil === 'ADMINISTRADOR' ? portalConfig.ADMINISTRADOR : portalConfig.PRATICANTE
  const nav = useSidebar()

  return (
    <div className="flex min-h-screen bg-surface text-on-surface">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-surface-lowest focus:px-4 focus:py-3 focus:text-[14px] focus:font-semibold focus:text-primary focus:shadow-modal">Pular para o conteúdo</a>
      <Sidebar
        user={user}
        subtitle={config.panelSubtitle}
        items={[{ label: config.navItem, href: '#conteudo', icon: <HomeIcon />, current: true }]}
        collapsed={nav.collapsed}
        onToggleCollapsed={nav.toggleCollapsed}
        mobileOpen={nav.mobileOpen}
        onCloseMobile={nav.closeMobile}
        onLogout={onLogout}
      />

      <main className={`min-h-screen bg-surface transition-[margin] duration-200 ${nav.collapsed ? 'ml-[84px] w-[calc(100%-84px)]' : 'ml-[260px] w-[calc(100%-260px)]'} max-900:ml-0 max-900:w-full`} id="conteudo">
        <header className="flex h-[72px] items-center gap-3 border-b border-surface-high bg-surface-lowest px-8 max-1050:px-6 max-760:h-16 max-760:px-4">
          <MenuButton onClick={nav.openMobile} />
          <div className="text-[13px] text-on-surface-variant max-500:text-[11px]">
            Painel <span className="px-2 text-outline-variant">/</span> <strong className="font-semibold text-tertiary">{config.navItem}</strong>
          </div>
          <div className="ml-auto flex items-center gap-4">
            <span className="flex items-center gap-2 text-[12px] font-medium text-on-surface-variant max-500:hidden">
              <i className="h-2 w-2 rounded-full bg-primary shadow-status-primary" /> Sessão ativa ({user.nomeUsuario})
            </span>
          </div>
        </header>

        <div className="mx-auto max-w-container px-16 pb-16 pt-10 max-1050:px-6 max-1050:py-8 max-760:px-5 max-760:pb-12 max-760:pt-6">
          <div className="mb-8 flex items-end justify-between gap-6 max-760:items-start max-760:gap-4 max-500:block">
            <div>
              <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">{config.eyebrow}</div>
              <h1 className="m-0 font-display text-headline-lg text-on-surface max-760:text-headline-lg-mobile">{config.title}</h1>
              <p className="mt-2 text-body-md text-on-surface-variant max-760:max-w-[320px]">{config.description}</p>
            </div>
          </div>

          <section className="overflow-hidden rounded-xl border border-surface-high bg-surface-lowest shadow-ambient">
            <div className="grid gap-4 p-8 max-500:p-6">
              <h2 className="m-0 font-display text-[20px] font-semibold leading-[28px] text-on-surface">Login realizado com sucesso</h2>
              <p className="m-0 flex flex-wrap items-center gap-2 text-[14px] text-on-surface-variant">
                Usuário: <strong className="text-on-surface">{user.nome}</strong> (<code className="rounded-full bg-primary/10 px-2.5 py-1 text-[12px] font-semibold text-on-primary-container">{user.nomeUsuario}</code>) · Perfil:{' '}
                <strong className="rounded-full bg-secondary-container px-2.5 py-1 text-[12px] font-bold text-on-secondary-container">{perfilLabel[user.perfil]}</strong>
              </p>
              <div className="rounded-lg border border-surface-high bg-surface-low p-4 text-[13px] leading-[20px] text-on-surface-variant">{config.notice}</div>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
