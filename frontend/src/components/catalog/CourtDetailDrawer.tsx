import { useEffect, useRef, useState } from 'react'
import { request } from '../../lib/api'
import type { CourtDetail } from '../../types/models'
import { Button } from '../Button'
import { IconButton } from '../IconButton'

type CourtDetailDrawerProps = {
  courtId: number | null
  onClose: () => void
}

const modoLabel: Record<string, string> = {
  AUTOMATICA: 'Confirmação automática',
  MANUAL: 'Confirmação manual',
}

export function CourtDetailDrawer({ courtId, onClose }: CourtDetailDrawerProps) {
  const [detail, setDetail] = useState<CourtDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [fotoAtiva, setFotoAtiva] = useState<string | null>(null)
  const [tentativa, setTentativa] = useState(0)
  const drawerRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const focoAnterior = document.activeElement as HTMLElement | null
    return () => {
      focoAnterior?.focus?.()
    }
  }, [])

  useEffect(() => {
    if (courtId == null) return
    let active = true
    request<CourtDetail>(`/api/quadras/catalogo/${courtId}`)
      .then((data) => {
        if (!active) return
        setDetail(data)
        setFotoAtiva(data.fotos[0]?.url ?? null)
      })
      .catch((erro) => {
        if (!active) return
        setError(erro instanceof Error ? erro.message : 'Não foi possível carregar a quadra')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key !== 'Tab') return
      const focaveis = drawerRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      if (!focaveis?.length) return
      const primeiro = focaveis[0]
      const ultimo = focaveis[focaveis.length - 1]
      if (event.shiftKey && document.activeElement === primeiro) {
        event.preventDefault()
        ultimo.focus()
      } else if (!event.shiftKey && document.activeElement === ultimo) {
        event.preventDefault()
        primeiro.focus()
      }
    }
    document.addEventListener('keydown', handleKey)
    document.body.style.overflow = 'hidden'
    return () => {
      active = false
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = ''
    }
  }, [courtId, onClose, tentativa])

  if (courtId == null) return null

  const fotoPrincipal = detail?.fotos.find((foto) => foto.url === fotoAtiva) ?? detail?.fotos[0]

  return (
    <div
      className="fixed inset-0 z-[40] flex justify-end bg-inverse-surface/50 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="court-detail-title"
        aria-busy={loading}
        className="flex h-full w-[min(560px,100%)] flex-col overflow-y-auto bg-surface-lowest shadow-modal"
      >
        <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-surface-high bg-surface-lowest px-6 py-4 max-500:px-4">
          <div className="min-w-0">
            <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
              Detalhes da quadra
            </div>
            <h2
              id="court-detail-title"
              title={detail?.nome}
              className="m-0 truncate font-display text-[20px] font-semibold text-on-surface"
            >
              {detail?.nome ?? 'Carregando quadra…'}
            </h2>
          </div>
          <IconButton label="Fechar detalhes" variant="plain" size="sm" onClick={onClose} autoFocus>
            ×
          </IconButton>
        </header>

        {loading && (
          <div className="grid gap-4 p-6">
            <span className="sr-only" role="status">
              Carregando detalhes da quadra…
            </span>
            <div className="h-[200px] animate-pulse rounded-lg bg-surface-container" />
            <div className="h-5 w-2/3 animate-pulse rounded bg-surface-container" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-surface-container" />
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="m-6 rounded-lg border border-error/20 bg-error-container px-4 py-3 text-[14px] font-medium text-on-error-container"
          >
            <p className="m-0">{error}</p>
            <Button
              variant="subtle"
              size="sm"
              className="mt-3"
              onClick={() => {
                setError(null)
                setLoading(true)
                setTentativa((atual) => atual + 1)
              }}
            >
              Tentar novamente
            </Button>
          </div>
        )}

        {detail && (
          <div className="grid gap-6 px-6 py-5 max-500:px-4">
            <section aria-label="Fotos">
              <div className="overflow-hidden rounded-lg border border-surface-high bg-surface-container">
                {fotoPrincipal ? (
                  <img
                    src={fotoPrincipal.url}
                    alt={`Foto de ${detail.nome}`}
                    className="h-[220px] w-full object-cover max-500:h-[180px]"
                  />
                ) : (
                  <div className="grid h-[160px] place-items-center text-[13px] text-on-surface-variant">
                    Nenhuma foto cadastrada
                  </div>
                )}
              </div>
              {detail.fotos.length > 1 && (
                <div className="mt-2 flex gap-2 overflow-x-auto">
                  {detail.fotos.map((foto, indice) => (
                    <button
                      key={foto.id ?? foto.url}
                      type="button"
                      onClick={() => setFotoAtiva(foto.url)}
                      aria-label={`Ver foto ${indice + 1} de ${detail.fotos.length}`}
                      aria-pressed={foto.url === fotoAtiva}
                      className={`h-14 w-20 flex-none overflow-hidden rounded border transition ${
                        foto.url === fotoAtiva ? 'border-primary' : 'border-surface-high opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img src={foto.url} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section aria-label="Informações" className="grid gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {detail.esportes.map((esporte) => (
                  <span
                    key={esporte.id}
                    className="rounded-full border border-primary/15 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-on-primary-container"
                  >
                    {esporte.nome}
                  </span>
                ))}
                <strong className="ml-auto text-[18px] font-semibold text-primary">
                  R$ {Number(detail.precoHora).toFixed(2).replace('.', ',')}
                  <small className="text-[12px] font-medium text-on-surface-variant">/h</small>
                </strong>
              </div>
              <dl className="grid gap-2 text-[13px] leading-[20px]">
                <InfoItem label="Endereço" value={`${detail.endereco} — ${detail.bairro}, ${detail.cidade}`} />
                <InfoItem
                  label="Funcionamento"
                  value={Object.values(detail.funcionamento ?? {}).join(' · ') || 'Não informado'}
                />
                <InfoItem
                  label="Cancelamento"
                  value={
                    detail.politicaCancelamento?.prazoHoras != null
                      ? `Até ${detail.politicaCancelamento.prazoHoras}h antes · reembolso de ${detail.politicaCancelamento.reembolsoPercentual ?? 0}%`
                      : 'Não informado'
                  }
                />
                <InfoItem label="Confirmação" value={modoLabel[detail.modoConfirmacao] ?? detail.modoConfirmacao} />
                <InfoItem label="Regras de uso" value={detail.regrasUso || 'Não informadas'} />
              </dl>
            </section>

            <section aria-label="Horários disponíveis" className="grid gap-2">
              <h3 className="m-0 font-display text-[15px] font-semibold text-tertiary">
                Horários de hoje
              </h3>
              <div className="grid grid-cols-4 gap-2 max-500:grid-cols-3">
                {detail.horarios.map((horario) => (
                  <span
                    key={horario.hora}
                    className={`rounded-lg border px-2 py-1.5 text-center text-[12px] font-semibold ${
                      horario.disponivel
                        ? 'border-primary/20 bg-primary/5 text-primary'
                        : 'border-surface-high bg-surface-container text-on-surface-variant line-through'
                    }`}
                    title={horario.disponivel ? 'Disponível' : 'Ocupado'}
                  >
                    {horario.hora}
                  </span>
                ))}
              </div>
              <small className="text-[12px] text-on-surface-variant">
                Grade padrão de 08:00 às 22:00, sujeita ao horário de funcionamento.
              </small>
            </section>

            <section aria-label="Avaliações" className="grid gap-2">
              <h3 className="m-0 font-display text-[15px] font-semibold text-tertiary">Avaliações</h3>
              {detail.avaliacoes.length ? null : (
                <div className="rounded-lg border border-surface-high bg-surface-low px-4 py-3 text-[13px] text-on-surface-variant">
                  Ainda sem avaliações. O módulo de avaliações (PT.07) será disponibilizado em breve.
                </div>
              )}
            </section>
          </div>
        )}
      </aside>
    </div>
  )
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-2 max-500:grid-cols-1 max-500:gap-0.5">
      <dt className="font-semibold text-tertiary">{label}</dt>
      <dd className="m-0 text-on-surface-variant">{value}</dd>
    </div>
  )
}
