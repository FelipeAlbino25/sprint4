import { useCallback, useMemo, useState, type ReactNode } from 'react'
import type { UserSession } from '../lib/auth'
import { useCatalog } from '../hooks/useCatalog'
import { useSidebar } from '../hooks/useSidebar'
import { Button } from '../components/Button'
import { CourtIcon, MenuButton, Sidebar } from '../components/Sidebar'
import { CatalogFilters } from '../components/catalog/CatalogFilters'
import { CourtCard } from '../components/catalog/CourtCard'
import { CourtDetailDrawer } from '../components/catalog/CourtDetailDrawer'
import { SportIcon } from '../components/catalog/SportIcon'

type PractitionerCatalogProps = {
  user: UserSession
  onLogout: () => void
}

const linhaDeCards =
  'grid grid-cols-3 gap-4 max-1050:-mx-6 max-1050:flex max-1050:snap-x max-1050:snap-mandatory max-1050:overflow-x-auto max-1050:px-6 max-1050:pb-2 max-760:-mx-5 max-760:px-5'
const itemDaLinha = 'max-1050:w-[300px] max-1050:flex-none max-1050:snap-start'

function TituloSecao({
  titulo,
  descricao,
  acao,
}: {
  titulo: string
  descricao?: string
  acao?: ReactNode
}) {
  return (
    <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="m-0 font-display text-[20px] font-semibold leading-[28px] text-on-surface">
          {titulo}
        </h2>
        {descricao && (
          <p className="mt-1 text-[13px] leading-[18px] text-on-surface-variant">{descricao}</p>
        )}
      </div>
      {acao}
    </header>
  )
}

export function PractitionerCatalog({ user, onLogout }: PractitionerCatalogProps) {
  const nav = useSidebar()
  const catalog = useCatalog()
  const [selected, setSelected] = useState<number | null>(null)
  const [expandido, setExpandido] = useState(false)
  const closeDetail = useCallback(() => setSelected(null), [])

  const irParaResultados = useCallback(() => {
    const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById('resultados-catalogo')?.scrollIntoView({
      behavior: reduzirMovimento ? 'auto' : 'smooth',
      block: 'start',
    })
  }, [])

  const populares = useMemo(
    () =>
      [...catalog.items]
        .filter((court) => court.reservasFimDeSemana > 0)
        .sort(
          (a, b) =>
            b.reservasFimDeSemana - a.reservasFimDeSemana ||
            a.nome.localeCompare(b.nome, 'pt-BR'),
        )
        .slice(0, 6),
    [catalog.items],
  )

  const esporteSelecionado = catalog.sports.find(
    (sport) => String(sport.id) === catalog.filters.esporteId,
  )
  const descricaoPertoDeVoce = esporteSelecionado
    ? `Mostrando quadras de ${esporteSelecionado.nome}.`
    : catalog.coords
      ? 'Distâncias calculadas a partir da sua localização.'
      : 'Informe sua cidade ou use sua localização para ver as mais próximas.'

  const visiveis = expandido ? catalog.items : catalog.items.slice(0, 3)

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
        subtitle="Área do praticante"
        items={[
          {
            label: 'Explorar quadras',
            href: '#conteudo',
            icon: <CourtIcon />,
            current: true,
            badge: catalog.total,
          },
        ]}
        collapsed={nav.collapsed}
        onToggleCollapsed={nav.toggleCollapsed}
        mobileOpen={nav.mobileOpen}
        onCloseMobile={nav.closeMobile}
        onLogout={onLogout}
      />

      <main
        className={`min-h-screen bg-surface transition-[margin] duration-200 ${
          nav.collapsed ? 'ml-[84px] w-[calc(100%-84px)]' : 'ml-[260px] w-[calc(100%-260px)]'
        } max-900:ml-0 max-900:w-full`}
        id="conteudo"
      >
        <header className="flex h-[72px] items-center gap-3 border-b border-surface-high bg-surface-lowest px-8 max-1050:px-6 max-760:h-16 max-760:px-4">
          <MenuButton onClick={nav.openMobile} />
          <div className="text-[13px] text-on-surface-variant max-500:text-[11px]">
            Painel <span className="px-2 text-outline-variant">/</span>{' '}
            <strong className="font-semibold text-tertiary">Explorar quadras</strong>
          </div>
          <div className="ml-auto flex items-center gap-4">
            <span className="flex items-center gap-2 text-[12px] font-medium text-on-surface-variant max-500:hidden">
              <i className="h-2 w-2 rounded-full bg-primary shadow-status-primary" /> Sessão ativa
              ({user.nomeUsuario})
            </span>
          </div>
        </header>

        <div className="mx-auto max-w-container px-16 pb-16 pt-10 max-1050:px-6 max-1050:py-8 max-760:px-5 max-760:pb-12 max-760:pt-6">
          <CatalogFilters
            filters={catalog.filters}
            sports={catalog.sports}
            coords={catalog.coords}
            geoError={catalog.geoError}
            geoLoading={catalog.geoLoading}
            onChange={catalog.update}
            onClear={catalog.clear}
            onUseLocation={catalog.useLocation}
            onSearch={() => {
              catalog.refresh()
              irParaResultados()
            }}
          />

          <section
            className="mt-8 scroll-mt-24"
            id="resultados-catalogo"
            aria-label="Quadras disponíveis perto de você"
          >
            <TituloSecao
              titulo="Quadras disponíveis perto de você"
              descricao={descricaoPertoDeVoce}
              acao={
                !catalog.loading && catalog.items.length > 3 ? (
                  <Button
                    variant="subtle"
                    size="sm"
                    onClick={() => setExpandido((atual) => !atual)}
                    aria-expanded={expandido}
                  >
                    {expandido ? 'Mostrar menos' : `Exibir todas (${catalog.items.length})`}
                  </Button>
                ) : null
              }
            />

            {catalog.error ? (
              <div
                role="alert"
                className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-[14px] font-medium text-on-error-container"
              >
                <p className="m-0">{catalog.error}</p>
                <Button variant="subtle" size="sm" className="mt-3" onClick={catalog.refresh}>
                  Tentar novamente
                </Button>
              </div>
            ) : catalog.loading ? (
              <div className={linhaDeCards} aria-busy="true">
                <span className="sr-only" role="status">
                  Buscando quadras…
                </span>
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className={`h-[300px] animate-pulse rounded-xl border border-surface-high bg-surface-container ${itemDaLinha}`}
                  />
                ))}
              </div>
            ) : catalog.items.length === 0 ? (
              <div className="rounded-xl border border-surface-high bg-surface-lowest px-6 py-12 text-center shadow-ambient">
                <span className="mx-auto mb-2 grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
                  <CourtIcon className="h-6 w-6" />
                </span>
                <strong className="block text-[15px] font-semibold text-on-surface">
                  Nenhuma quadra encontrada
                </strong>
                <span className="mt-1 block text-[13px] text-on-surface-variant">
                  Tente mudar a busca, os filtros ou a localização.
                </span>
                <Button variant="subtle" size="sm" className="mt-4" onClick={catalog.clear}>
                  Limpar filtros
                </Button>
              </div>
            ) : (
              <div
                className={
                  expandido
                    ? 'grid grid-cols-3 gap-4 max-1050:grid-cols-2 max-760:grid-cols-1'
                    : linhaDeCards
                }
              >
                {visiveis.map((court) => (
                  <div key={court.id} className={expandido ? '' : itemDaLinha}>
                    <CourtCard court={court} onOpen={() => setSelected(court.id)} />
                  </div>
                ))}
              </div>
            )}
          </section>

          {!catalog.loading && !catalog.error && (
            <section className="mt-10 max-760:mt-8" aria-label="Populares este fim de semana">
              <TituloSecao
                titulo="Populares este fim de semana"
                descricao="Quadras com mais reservas para sábado e domingo."
              />
              {populares.length ? (
                <div className={linhaDeCards}>
                  {populares.map((court) => (
                    <div key={court.id} className={itemDaLinha}>
                      <CourtCard
                        court={court}
                        onOpen={() => setSelected(court.id)}
                        selo={`${court.reservasFimDeSemana} ${
                          court.reservasFimDeSemana === 1 ? 'reserva' : 'reservas'
                        }`}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-surface-high bg-surface-lowest px-5 py-6 text-[13px] text-on-surface-variant shadow-ambient">
                  Ainda não há reservas para este fim de semana.
                </div>
              )}
            </section>
          )}

          <section className="mt-10 max-760:mt-8" aria-label="Buscar por esporte">
            <TituloSecao
              titulo="Buscar por esporte"
              descricao="Toque em um esporte para filtrar as quadras."
            />
            {catalog.sports.length ? (
              <div className="grid grid-cols-5 gap-3 max-1050:grid-cols-3 max-760:grid-cols-2 max-500:grid-cols-2">
                {catalog.sports.map((sport) => {
                  const selecionado = catalog.filters.esporteId === String(sport.id)
                  return (
                    <button
                      key={sport.id}
                      type="button"
                      aria-pressed={selecionado}
                      onClick={() => {
                        catalog.update('esporteId', selecionado ? '' : String(sport.id))
                        setExpandido(false)
                        irParaResultados()
                      }}
                      className={`group flex flex-col items-center gap-3 rounded-xl border px-3 py-5 text-center transition duration-150 ${
                        selecionado
                          ? 'border-primary bg-primary/10 text-primary shadow-ambient'
                          : 'border-surface-high bg-surface-lowest text-on-surface-variant hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary hover:shadow-ambient'
                      }`}
                    >
                      <span
                        className={`grid h-12 w-12 place-items-center rounded-full transition ${
                          selecionado
                            ? 'bg-primary text-on-primary'
                            : 'bg-primary/10 text-primary group-hover:bg-primary/15'
                        }`}
                      >
                        <SportIcon nome={sport.nome} />
                      </span>
                      <span className="text-[13px] font-semibold">{sport.nome}</span>
                    </button>
                  )
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-surface-high bg-surface-lowest px-5 py-6 text-[13px] text-on-surface-variant shadow-ambient">
                Nenhum esporte cadastrado no catálogo.
              </div>
            )}
          </section>
        </div>
      </main>

      {selected != null && (
        <CourtDetailDrawer key={selected} courtId={selected} onClose={closeDetail} />
      )}
    </div>
  )
}
