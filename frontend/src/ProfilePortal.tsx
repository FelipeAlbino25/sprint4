import { getInitials, perfilLabel, type UserSession } from './auth'

type ProfilePortalProps = {
  user: UserSession
  onLogout: () => void
}

const portalConfig = {
  ADMINISTRADOR: {
    panelSubtitle: 'PAINEL ADMINISTRATIVO',
    navLabel: 'ADMINISTRAÇÃO',
    navItem: 'Visão geral',
    eyebrow: 'ADMINISTRAÇÃO',
    title: 'Área do Administrador',
    description: 'Você está autenticado como Administrador do sistema.',
    notice:
      'As funcionalidades administrativas específicas (como aprovação de proprietários e moderação de cadastros) pertencem a outros requisitos funcionais ainda não implementados neste mock.',
  },
  PRATICANTE: {
    panelSubtitle: 'ÁREA DO PRATICANTE',
    navLabel: 'ATIVIDADES',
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
  const initials = getInitials(user.nome)

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <a className="brand" href="#inicio">
          <span className="brand-mark">q.</span>
          <span>
            quadra<span className="brand-light">base</span>
            <small>{config.panelSubtitle}</small>
          </span>
        </a>
        <div className="nav-label">{config.navLabel}</div>
        <a className="nav-item active" href="#inicio">
          <span className="nav-icon">▦</span>
          {config.navItem}
        </a>
        <div className="sidebar-bottom">
          <div className="avatar">{initials}</div>
          <div className="profile">
            <strong>{user.nome}</strong>
            <span>{perfilLabel[user.perfil]}</span>
          </div>
          <button
            type="button"
            className="logout-button"
            onClick={onLogout}
            title="Encerrar sessão"
          >
            Sair
          </button>
        </div>
      </aside>

      <main className="main-area" id="inicio">
        <header className="topbar">
          <div className="breadcrumbs">
            Painel <span>/</span> <strong>{config.navItem}</strong>
          </div>
          <div className="topbar-right">
            <span className="connection">
              <i /> Sessão ativa ({user.nomeUsuario})
            </span>
            <button type="button" className="button subtle" onClick={onLogout}>
              Sair
            </button>
            <div className="avatar small">{initials}</div>
          </div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">{config.eyebrow}</div>
              <h1>{config.title}</h1>
              <p>{config.description}</p>
            </div>
          </div>

          <section className="table-card portal-card">
            <div className="portal-card-body">
              <h2>Login realizado com sucesso</h2>
              <p className="portal-meta">
                Usuário: <strong>{user.nome}</strong> (<code>{user.nomeUsuario}</code>) · Perfil:{' '}
                <strong>{perfilLabel[user.perfil]}</strong>
              </p>
              <div className="inline-info">{config.notice}</div>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}

