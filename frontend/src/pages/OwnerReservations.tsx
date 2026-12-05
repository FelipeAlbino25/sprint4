import { useCallback, useEffect, useState, type FormEvent } from 'react'
import type { UserSession } from '../lib/auth'
import { request } from '../lib/api'
import type { Court, Reservation, ReservationActionResponse } from '../types/models'
import { Button } from '../components/Button'
import { Field } from '../components/Field'
import { IconButton } from '../components/IconButton'
import { Input } from '../components/Input'
import { Select } from '../components/Select'
import { Textarea } from '../components/Textarea'
import { CalendarIcon } from '../components/Sidebar'

type OwnerReservationsProps = {
  user: UserSession
  courts: Pick<Court, 'id' | 'nome'>[]
  onPendingCountChange?: (count: number) => void
}

const statusLabels: Record<string, string> = {
  AGUARDANDO_PAGAMENTO: 'Aguardando pagamento',
  AGUARDANDO_CONFIRMACAO: 'Aguardando confirmação',
  CONFIRMADA: 'Confirmada',
  RECUSADA: 'Recusada',
  CANCELADA: 'Cancelada',
  CONCLUIDA: 'Concluída',
}

const statusBadgeClass: Record<string, string> = {
  AGUARDANDO_CONFIRMACAO: 'bg-secondary-container text-on-secondary-container',
  CONFIRMADA: 'bg-primary/10 text-primary',
  AGUARDANDO_PAGAMENTO: 'bg-tertiary-container/40 text-on-tertiary-container',
  CONCLUIDA: 'bg-surface-container-high text-on-surface-variant',
  RECUSADA: 'bg-error-container text-on-error-container',
  CANCELADA: 'bg-error-container text-on-error-container',
}

const noticeKindClass = {
  success: 'border-primary/20 bg-primary/10 text-on-primary-container',
  error: 'border-error/20 bg-error-container text-on-error-container',
}

const readOnlyStatuses = new Set(['CONCLUIDA', 'CANCELADA', 'RECUSADA'])
const sectionClass = 'border-b border-surface-high py-5 last:border-b-0'
const sectionTitleClass =
  'mb-3 mt-0 font-display text-[16px] font-semibold leading-[24px] text-tertiary'
const tdClass =
  'h-[72px] border-t border-surface-high px-4 text-[14px] text-on-surface-variant first:pl-6 last:pr-6 max-760:px-3'
const thClass =
  'h-11 px-4 text-[11px] font-bold uppercase tracking-[0.08em] text-on-surface-variant first:pl-6 last:pr-6 max-760:px-3'

function formatCurrency(value: string | number): string {
  return `R$ ${Number(value).toFixed(2).replace('.', ',')}`
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR')
}

function formatTimeRange(inicioIso: string, fimIso: string): string {
  const opts: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' }
  const inicio = new Date(inicioIso).toLocaleTimeString('pt-BR', opts)
  const fim = new Date(fimIso).toLocaleTimeString('pt-BR', opts)
  return `${inicio} – ${fim}`
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function OwnerReservations({
  user,
  courts,
  onPendingCountChange,
}: OwnerReservationsProps) {
  const [reservas, setReservas] = useState<Reservation[]>([])
  const [summary, setSummary] = useState({ total: 0, pendentes: 0, confirmadas: 0 })
  const [quadraFilter, setQuadraFilter] = useState('TODAS')
  const [statusFilter, setStatusFilter] = useState('TODOS')
  const [dataInicio, setDataInicio] = useState('')
  const [dataFim, setDataFim] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ text: string; kind: 'success' | 'error' } | null>(null)

  const [selectedDetails, setSelectedDetails] = useState<Reservation | null>(null)
  const [actionModal, setActionModal] = useState<{
    kind: 'recusar' | 'cancelar'
    reserva: Reservation
  } | null>(null)
  const [justificativa, setJustificativa] = useState('')
  const [modalError, setModalError] = useState<string | null>(null)

  const hasActiveFilters =
    quadraFilter !== 'TODAS' || statusFilter !== 'TODOS' || dataInicio !== '' || dataFim !== ''

  const loadSummary = useCallback(async () => {
    try {
      const todas = await request<Reservation[]>(`/api/reservas?proprietarioId=${user.id}`)
      const pendentes = todas.filter((r) => r.status === 'AGUARDANDO_CONFIRMACAO').length
      const confirmadas = todas.filter((r) => r.status === 'CONFIRMADA').length
      setSummary({ total: todas.length, pendentes, confirmadas })
      onPendingCountChange?.(pendentes)
    } catch {
      // resumo atualizado na consulta principal
    }
  }, [user.id, onPendingCountChange])

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ proprietarioId: String(user.id) })
      if (quadraFilter !== 'TODAS') params.set('quadraId', quadraFilter)
      if (statusFilter !== 'TODOS') params.set('status', statusFilter)
      if (dataInicio) params.set('dataInicio', dataInicio)
      if (dataFim) params.set('dataFim', dataFim)

      const items = await request<Reservation[]>(`/api/reservas?${params.toString()}`)
      setReservas(items)

      if (!hasActiveFilters) {
        const pendentes = items.filter((r) => r.status === 'AGUARDANDO_CONFIRMACAO').length
        const confirmadas = items.filter((r) => r.status === 'CONFIRMADA').length
        setSummary({ total: items.length, pendentes, confirmadas })
        onPendingCountChange?.(pendentes)
      } else {
        void loadSummary()
      }
    } catch (error) {
      setNotice({
        text: error instanceof Error ? error.message : 'Não foi possível carregar as reservas.',
        kind: 'error',
      })
    } finally {
      setLoading(false)
    }
  }, [
    user.id,
    quadraFilter,
    statusFilter,
    dataInicio,
    dataFim,
    hasActiveFilters,
    loadSummary,
    onPendingCountChange,
  ])

  useEffect(() => {
    void refresh()
  }, [refresh])

  function clearFilters() {
    setQuadraFilter('TODAS')
    setStatusFilter('TODOS')
    setDataInicio('')
    setDataFim('')
    setNotice(null)
  }

  function openActionModal(kind: 'recusar' | 'cancelar', reserva: Reservation) {
    setSelectedDetails(null)
    setJustificativa('')
    setModalError(null)
    setActionModal({ kind, reserva })
  }

  async function handleConfirm(reserva: Reservation) {
    const praticanteNome = reserva.praticante?.nome ?? 'Praticante'
    const ok = window.confirm(
      `Confirmar a reserva de ${praticanteNome} em “${reserva.quadra.nome}” (${formatDate(reserva.inicio)} às ${formatTimeRange(reserva.inicio, reserva.fim)})?`,
    )
    if (!ok) return

    setBusy(true)
    setNotice(null)
    try {
      const result = await request<ReservationActionResponse>(
        `/api/reservas/${reserva.id}/confirmar`,
        {
          method: 'PATCH',
          body: JSON.stringify({ proprietarioId: user.id }),
        },
      )
      setNotice({
        text: `${result.mensagem} Notificação registrada para o praticante.`,
        kind: 'success',
      })
      if (selectedDetails?.id === reserva.id) {
        setSelectedDetails(result.reserva)
      }
      await refresh()
    } catch (error) {
      setNotice({
        text: error instanceof Error ? error.message : 'Não foi possível confirmar a reserva.',
        kind: 'error',
      })
    } finally {
      setBusy(false)
    }
  }

  async function handleSubmitAction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!actionModal) return

    const textoLimpo = justificativa.trim()
    if (!textoLimpo) {
      setModalError('Informe a justificativa obrigatória.')
      return
    }

    setBusy(true)
    setModalError(null)
    setNotice(null)
    try {
      const endpoint =
        actionModal.kind === 'recusar'
          ? `/api/reservas/${actionModal.reserva.id}/recusar`
          : `/api/reservas/${actionModal.reserva.id}/cancelar`

      const result = await request<ReservationActionResponse>(endpoint, {
        method: 'PATCH',
        body: JSON.stringify({
          proprietarioId: user.id,
          justificativa: textoLimpo,
        }),
      })

      setActionModal(null)
      setJustificativa('')
      setNotice({ text: result.mensagem, kind: 'success' })
      await refresh()
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : 'Não foi possível concluir a operação.',
      )
    } finally {
      setBusy(false)
    }
  }

  const modalReservaPaga =
    actionModal !== null &&
    (actionModal.reserva.status === 'CONFIRMADA' ||
      actionModal.reserva.status === 'AGUARDANDO_CONFIRMACAO' ||
      actionModal.reserva.transacoes.some((t) => t.tipo === 'PAGAMENTO'))

  return (
    <div className="mx-auto max-w-container px-16 pb-16 pt-10 max-1050:px-6 max-1050:py-8 max-760:px-5 max-760:pb-12 max-760:pt-6">
      <div className="mb-8 flex items-end justify-between gap-6 max-760:items-start max-760:gap-4 max-500:block">
        <div>
          <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
            Ocupação e agenda
          </div>
          <h1 className="m-0 font-display text-headline-lg text-on-surface max-760:text-headline-lg-mobile">
            Gestão de reservas
          </h1>
          <p className="mt-2 text-body-md text-on-surface-variant max-760:max-w-[340px]">
            Confirme pendências, recuse solicitações ou cancele reservas ativas com histórico e
            notificações.
          </p>
        </div>
        <Button
          variant="subtle"
          onClick={() => void refresh()}
          disabled={loading || busy}
          className="max-760:whitespace-nowrap max-500:mt-4"
        >
          ↻ Atualizar lista
        </Button>
      </div>

      {notice && (
        <div
          className={`mb-6 flex items-center gap-3 rounded-lg border px-4 py-3 text-[14px] font-medium shadow-ambient ${noticeKindClass[notice.kind]}`}
          role="status"
        >
          <span className="font-bold">{notice.kind === 'success' ? '✓' : '!'}</span>
          <span>{notice.text}</span>
          <button
            type="button"
            className="ml-auto rounded-full p-1 text-[18px] leading-none text-inherit opacity-70 transition hover:opacity-100"
            onClick={() => setNotice(null)}
            aria-label="Fechar aviso"
          >
            ×
          </button>
        </div>
      )}

      <section
        className="mb-6 grid grid-cols-3 gap-4 max-760:gap-3 max-500:grid-cols-1"
        aria-label="Resumo das reservas"
      >
        <button
          type="button"
          onClick={() => setStatusFilter('TODOS')}
          title="Ver todas as reservas"
          className="grid grid-cols-[48px_1fr_auto] items-center gap-4 rounded-lg border border-surface-high bg-surface-lowest p-5 text-left shadow-ambient transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lift max-1050:grid-cols-[44px_1fr] max-760:grid-cols-[40px_1fr] max-760:gap-3 max-760:p-4 max-500:grid-cols-[44px_1fr_auto]"
        >
          <div className="grid h-12 w-12 place-items-center rounded-lg bg-primary/10 text-primary max-1050:h-11 max-1050:w-11 max-760:h-10 max-760:w-10 max-500:h-11 max-500:w-11">
            <CalendarIcon className="h-5 w-5" />
          </div>
          <div className="grid gap-1">
            <span className="text-[13px] font-medium text-on-surface-variant max-760:text-[12px]">
              Total de reservas
            </span>
            <strong className="font-display text-headline-md text-on-surface max-760:text-[22px]">
              {summary.total}
            </strong>
          </div>
          <small className="self-end text-right text-[11px] font-medium text-outline max-1050:hidden max-500:block">
            em suas quadras
          </small>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('AGUARDANDO_CONFIRMACAO')}
          title="Filtrar reservas aguardando confirmação"
          className={`grid grid-cols-[48px_1fr_auto] items-center gap-4 rounded-lg border bg-surface-lowest p-5 text-left shadow-ambient transition hover:-translate-y-0.5 hover:border-secondary hover:shadow-lift max-1050:grid-cols-[44px_1fr] max-760:grid-cols-[40px_1fr] max-760:gap-3 max-760:p-4 max-500:grid-cols-[44px_1fr_auto] ${
            statusFilter === 'AGUARDANDO_CONFIRMACAO'
              ? 'border-secondary ring-2 ring-secondary/20'
              : 'border-surface-high'
          }`}
        >
          <div className="grid h-12 w-12 place-items-center rounded-lg bg-secondary-container text-[20px] text-on-secondary-container max-1050:h-11 max-1050:w-11 max-760:h-10 max-760:w-10 max-760:text-[18px] max-500:h-11 max-500:w-11">
            ◷
          </div>
          <div className="grid gap-1">
            <span className="text-[13px] font-medium text-on-surface-variant max-760:text-[12px]">
              Aguardando confirmação
            </span>
            <strong className="font-display text-headline-md text-on-surface max-760:text-[22px]">
              {summary.pendentes}
            </strong>
          </div>
          <small className="self-end text-right text-[11px] font-medium text-outline max-1050:hidden max-500:block">
            ação necessária
          </small>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('CONFIRMADA')}
          title="Filtrar reservas confirmadas"
          className={`grid grid-cols-[48px_1fr_auto] items-center gap-4 rounded-lg border bg-surface-lowest p-5 text-left shadow-ambient transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lift max-1050:grid-cols-[44px_1fr] max-760:grid-cols-[40px_1fr] max-760:gap-3 max-760:p-4 max-500:grid-cols-[44px_1fr_auto] ${
            statusFilter === 'CONFIRMADA'
              ? 'border-primary ring-2 ring-primary/20'
              : 'border-surface-high'
          }`}
        >
          <div className="grid h-12 w-12 place-items-center rounded-lg bg-primary-container/40 text-[20px] text-on-primary-container max-1050:h-11 max-1050:w-11 max-760:h-10 max-760:w-10 max-760:text-[18px] max-500:h-11 max-500:w-11">
            ✓
          </div>
          <div className="grid gap-1">
            <span className="text-[13px] font-medium text-on-surface-variant max-760:text-[12px]">
              Confirmadas
            </span>
            <strong className="font-display text-headline-md text-on-surface max-760:text-[22px]">
              {summary.confirmadas}
            </strong>
          </div>
          <small className="self-end text-right text-[11px] font-medium text-outline max-1050:hidden max-500:block">
            horários garantidos
          </small>
        </button>
      </section>

      <section className="overflow-hidden rounded-xl border border-surface-high bg-surface-lowest shadow-ambient">
        <div className="flex items-center justify-between gap-4 px-6 pb-4 pt-6 max-760:p-5 max-500:items-start max-500:gap-3">
          <div>
            <h2 className="m-0 font-display text-[20px] font-semibold leading-[28px] text-on-surface">
              Reservas registradas
            </h2>
            <p className="mt-1 text-[14px] leading-[20px] text-on-surface-variant">
              Filtre por quadra, status ou período. Reservas concluídas, recusadas ou canceladas
              permitem apenas leitura.
            </p>
          </div>
          {hasActiveFilters && (
            <Button variant="subtle" size="sm" onClick={clearFilters}>
              ✕ Limpar filtros
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-y border-surface-high bg-surface-low px-6 py-4 max-760:px-5">
          <label className="flex items-center gap-2 text-[13px] font-medium text-on-surface-variant">
            <span>Quadra:</span>
            <Select
              controlSize="sm"
              aria-label="Filtrar por quadra"
              className="w-auto min-w-[180px]"
              value={quadraFilter}
              onChange={(event) => setQuadraFilter(event.target.value)}
            >
              <option value="TODAS">Todas as quadras</option>
              {courts.map((court) => (
                <option key={court.id} value={String(court.id)}>
                  {court.nome}
                </option>
              ))}
            </Select>
          </label>

          <label className="flex items-center gap-2 text-[13px] font-medium text-on-surface-variant">
            <span>Status:</span>
            <Select
              controlSize="sm"
              aria-label="Filtrar por status"
              className="w-auto min-w-[190px]"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="TODOS">Todos os status</option>
              <option value="AGUARDANDO_CONFIRMACAO">Aguardando confirmação</option>
              <option value="CONFIRMADA">Confirmada</option>
              <option value="AGUARDANDO_PAGAMENTO">Aguardando pagamento</option>
              <option value="CONCLUIDA">Concluída</option>
              <option value="RECUSADA">Recusada</option>
              <option value="CANCELADA">Cancelada</option>
            </Select>
          </label>

          <label className="flex items-center gap-2 text-[13px] font-medium text-on-surface-variant">
            <span>De:</span>
            <Input
              controlSize="sm"
              type="date"
              aria-label="Data inicial do período"
              className="w-auto"
              value={dataInicio}
              onChange={(event) => setDataInicio(event.target.value)}
            />
          </label>

          <label className="flex items-center gap-2 text-[13px] font-medium text-on-surface-variant">
            <span>Até:</span>
            <Input
              controlSize="sm"
              type="date"
              aria-label="Data final do período"
              className="w-auto"
              value={dataFim}
              onChange={(event) => setDataFim(event.target.value)}
            />
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="bg-surface-low">
              <tr>
                <th className={thClass}>Quadra</th>
                <th className={thClass}>Praticante</th>
                <th className={thClass}>Data e horário</th>
                <th className={thClass}>Valor</th>
                <th className={thClass}>Status</th>
                <th className={`${thClass} text-right`}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="h-[200px] border-t border-surface-high px-6 py-6 text-center text-[14px] text-on-surface-variant"
                  >
                    Carregando reservas…
                  </td>
                </tr>
              ) : reservas.length === 0 ? (
                <tr>
                  <td colSpan={6} className="h-[200px] border-t border-surface-high px-6 py-6 text-center">
                    <span className="mx-auto mb-2 grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
                      <CalendarIcon className="h-6 w-6" />
                    </span>
                    <strong className="block text-[15px] font-semibold text-on-surface">
                      {hasActiveFilters
                        ? 'Nenhuma reserva encontrada para os filtros informados'
                        : 'Nenhuma reserva registrada nas suas quadras'}
                    </strong>
                    <span className="mt-1 block text-[13px] text-on-surface-variant">
                      {hasActiveFilters
                        ? 'Tente ajustar quadra, status ou período selecionado.'
                        : 'Quando praticantes reservarem horários, elas aparecerão aqui.'}
                    </span>
                    {hasActiveFilters && (
                      <Button size="sm" className="mx-auto mt-4" onClick={clearFilters}>
                        Limpar filtros
                      </Button>
                    )}
                  </td>
                </tr>
              ) : (
                reservas.map((reserva) => {
                  const podeConfirmar = reserva.status === 'AGUARDANDO_CONFIRMACAO'
                  const podeRecusar = reserva.status === 'AGUARDANDO_CONFIRMACAO'
                  const podeCancelar =
                    reserva.status === 'CONFIRMADA' ||
                    reserva.status === 'AGUARDANDO_PAGAMENTO'

                  return (
                    <tr key={reserva.id} className="transition hover:bg-surface-low">
                      <td className={tdClass}>
                        <div className="flex min-w-[210px] items-center gap-3">
                          <div className="grid h-10 w-10 flex-none place-items-center rounded-lg bg-primary/10 text-primary">
                            <CalendarIcon className="h-5 w-5" />
                          </div>
                          <div className="grid gap-0.5">
                            <strong className="text-[14px] font-semibold text-on-surface">
                              {reserva.quadra.nome}
                            </strong>
                            <span className="text-[12px] text-on-surface-variant">
                              Confirmação{' '}
                              {reserva.quadra.modoConfirmacao === 'MANUAL'
                                ? 'manual'
                                : 'automática'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className={tdClass}>
                        <div className="grid gap-0.5">
                          <strong className="text-[14px] font-semibold text-on-surface">
                            {reserva.praticante?.nome ?? 'Praticante não informado'}
                          </strong>
                          <span className="text-[12px] text-on-surface-variant">
                            {reserva.praticante ? `@${reserva.praticante.nomeUsuario}` : '—'}
                          </span>
                        </div>
                      </td>
                      <td className={tdClass}>
                        <div className="grid gap-0.5 whitespace-nowrap">
                          <strong className="text-[14px] font-semibold text-on-surface">
                            {formatDate(reserva.inicio)}
                          </strong>
                          <span className="text-[12px] text-on-surface-variant">
                            {formatTimeRange(reserva.inicio, reserva.fim)}
                          </span>
                        </div>
                      </td>
                      <td className={tdClass}>
                        <strong className="whitespace-nowrap text-[14px] font-semibold text-on-surface">
                          {formatCurrency(reserva.valorTotal)}
                        </strong>
                      </td>
                      <td className={tdClass}>
                        <span
                          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            statusBadgeClass[reserva.status] ??
                            'bg-surface-container-high text-on-surface-variant'
                          }`}
                        >
                          <i className="h-1.5 w-1.5 rounded-full bg-current" />
                          {statusLabels[reserva.status] ?? reserva.status}
                        </span>
                      </td>
                      <td className={tdClass}>
                        <div className="flex justify-end gap-1">
                          {podeConfirmar && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleConfirm(reserva)}
                              aria-label={`Confirmar reserva #${reserva.id}`}
                              title="Confirmar reserva"
                              className="grid h-9 w-9 place-items-center rounded-lg border border-transparent bg-transparent text-[16px] font-bold text-primary transition hover:border-primary/25 hover:bg-primary/10"
                            >
                              ✓
                            </button>
                          )}
                          {podeRecusar && (
                            <IconButton
                              label={`Recusar reserva #${reserva.id}`}
                              title="Recusar reserva (com reembolso integral)"
                              variant="danger"
                              size="xs"
                              disabled={busy}
                              onClick={() => openActionModal('recusar', reserva)}
                            >
                              ✕
                            </IconButton>
                          )}
                          {podeCancelar && (
                            <IconButton
                              label={`Cancelar reserva #${reserva.id}`}
                              title="Cancelar reserva ativa"
                              variant="danger"
                              size="xs"
                              disabled={busy}
                              onClick={() => openActionModal('cancelar', reserva)}
                            >
                              ⊘
                            </IconButton>
                          )}
                          <IconButton
                            label={`Ver detalhes da reserva #${reserva.id}`}
                            title="Ver detalhes, histórico e notificações"
                            variant="ghost"
                            size="xs"
                            onClick={() => setSelectedDetails(reserva)}
                          >
                            ≡
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <footer className="flex min-h-[52px] items-center gap-1 border-t border-surface-high px-6 text-[12px] font-medium text-on-surface-variant max-760:px-5">
          Exibindo <strong className="text-on-surface">{reservas.length}</strong> de{' '}
          <strong className="text-on-surface">{summary.total}</strong> reservas
          <span className="ml-auto max-760:hidden">
            Gateway de pagamento e notificações operam em modo simulado
          </span>
        </footer>
      </section>

      {actionModal && (
        <div
          className="fixed inset-0 z-[40] flex items-center justify-center bg-inverse-surface/50 p-6 backdrop-blur-[2px] max-500:p-3"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busy) setActionModal(null)
          }}
        >
          <section
            className="flex max-h-[min(90vh,900px)] w-[min(640px,100%)] flex-col overflow-hidden rounded-xl bg-surface-lowest shadow-modal max-500:max-h-[94vh]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="action-modal-title"
          >
            <header className="flex items-center justify-between border-b border-surface-high px-6 pb-4 pt-5 max-500:px-4">
              <div>
                <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-error">
                  {actionModal.kind === 'recusar'
                    ? 'Recusa de reserva'
                    : 'Cancelamento de reserva'}
                </div>
                <h2 id="action-modal-title" className="m-0 font-display text-headline-md text-on-surface">
                  {actionModal.kind === 'recusar'
                    ? `Recusar reserva #${actionModal.reserva.id}`
                    : `Cancelar reserva #${actionModal.reserva.id}`}
                </h2>
              </div>
              <IconButton
                label="Fechar"
                variant="plain"
                size="xs"
                disabled={busy}
                onClick={() => setActionModal(null)}
              >
                ×
              </IconButton>
            </header>

            <form className="flex min-h-0 flex-col" onSubmit={(event) => void handleSubmitAction(event)}>
              <div className="overflow-y-auto px-6 pb-3 pt-1 max-500:px-4">
                <div className={sectionClass}>
                  <h3 className={sectionTitleClass}>Resumo da reserva</h3>
                  <div className="grid grid-cols-2 gap-3 max-500:grid-cols-1">
                    <div className="rounded-lg border border-surface-high bg-surface-low px-3.5 py-2.5">
                      <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-outline">
                        Quadra
                      </span>
                      <strong className="text-[14px] text-on-surface">
                        {actionModal.reserva.quadra.nome}
                      </strong>
                    </div>
                    <div className="rounded-lg border border-surface-high bg-surface-low px-3.5 py-2.5">
                      <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-outline">
                        Praticante
                      </span>
                      <strong className="text-[14px] text-on-surface">
                        {actionModal.reserva.praticante?.nome ?? '—'}
                      </strong>
                    </div>
                    <div className="rounded-lg border border-surface-high bg-surface-low px-3.5 py-2.5">
                      <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-outline">
                        Data e horário
                      </span>
                      <strong className="text-[14px] text-on-surface">
                        {formatDate(actionModal.reserva.inicio)} ·{' '}
                        {formatTimeRange(actionModal.reserva.inicio, actionModal.reserva.fim)}
                      </strong>
                    </div>
                    <div className="rounded-lg border border-surface-high bg-surface-low px-3.5 py-2.5">
                      <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-outline">
                        Valor da reserva
                      </span>
                      <strong className="text-[14px] text-on-surface">
                        {formatCurrency(actionModal.reserva.valorTotal)}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className={sectionClass}>
                  <div className="rounded-lg border border-secondary/30 bg-secondary-container/60 px-4 py-3 text-[13px] leading-[20px] text-on-secondary-container">
                    {modalReservaPaga ? (
                      <>
                        <strong>Reembolso integral automático (simulado):</strong> ao confirmar esta
                        ação, o sistema registrará uma solicitação de reembolso integral de{' '}
                        <strong>{formatCurrency(actionModal.reserva.valorTotal)}</strong> ao
                        praticante, atualizará o histórico (RNG-7) e registrará uma notificação com
                        a justificativa informada.
                        {actionModal.kind === 'cancelar' &&
                          ' O horário também será liberado imediatamente para novas reservas.'}
                      </>
                    ) : (
                      <>
                        <strong>Cancelamento sem cobrança:</strong> esta reserva ainda aguarda
                        pagamento, portanto não há valor a reembolsar. O horário será liberado
                        imediatamente e o praticante será notificado com a justificativa informada.
                      </>
                    )}
                  </div>
                </div>

                <div className={sectionClass}>
                  {modalError && (
                    <div
                      className="mb-4 flex items-center gap-3 rounded-lg border border-error/20 bg-error-container px-4 py-3 text-[13px] font-medium text-on-error-container"
                      role="alert"
                    >
                      <span className="font-bold">!</span>
                      <span>{modalError}</span>
                    </div>
                  )}
                  <Field
                    label="Justificativa"
                    required
                    hint="Campo obrigatório (PR.03 RN-3). Ficará registrado no histórico e será enviado na notificação ao praticante."
                  >
                    <Textarea
                      required
                      autoFocus
                      rows={3}
                      value={justificativa}
                      onChange={(event) => {
                        setJustificativa(event.target.value)
                        if (modalError) setModalError(null)
                      }}
                      placeholder={
                        actionModal.kind === 'recusar'
                          ? 'Explique o motivo da recusa (ex.: evento interno ou manutenção excepcional).'
                          : 'Explique o motivo do cancelamento (ex.: chuva forte ou reparo emergencial).'
                      }
                      disabled={busy}
                    />
                  </Field>
                </div>
              </div>

              <footer className="flex items-center justify-between gap-3 border-t border-surface-high bg-surface-low px-6 py-4 max-500:px-4">
                <span className="text-[12px] text-on-surface-variant">
                  <b className="text-error">*</b> Campo obrigatório
                </span>
                <div className="flex gap-2">
                  <Button variant="subtle" disabled={busy} onClick={() => setActionModal(null)}>
                    Voltar
                  </Button>
                  <Button type="submit" variant="dangerSolid" disabled={busy}>
                    {busy
                      ? 'Processando…'
                      : actionModal.kind === 'recusar'
                        ? 'Confirmar recusa e reembolsar'
                        : modalReservaPaga
                          ? 'Confirmar cancelamento e reembolsar'
                          : 'Confirmar cancelamento'}
                  </Button>
                </div>
              </footer>
            </form>
          </section>
        </div>
      )}

      {selectedDetails && (
        <div
          className="fixed inset-0 z-[40] flex items-center justify-center bg-inverse-surface/50 p-6 backdrop-blur-[2px] max-500:p-3"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedDetails(null)
          }}
        >
          <section
            className="flex max-h-[min(90vh,900px)] w-[min(680px,100%)] flex-col overflow-hidden rounded-xl bg-surface-lowest shadow-modal max-500:max-h-[94vh]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="details-modal-title"
          >
            <header className="flex items-center justify-between border-b border-surface-high px-6 pb-4 pt-5 max-500:px-4">
              <div>
                <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
                  Detalhes da reserva
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 id="details-modal-title" className="m-0 font-display text-headline-md text-on-surface">
                    Reserva #{selectedDetails.id}
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      statusBadgeClass[selectedDetails.status] ??
                      'bg-surface-container-high text-on-surface-variant'
                    }`}
                  >
                    <i className="h-1.5 w-1.5 rounded-full bg-current" />
                    {statusLabels[selectedDetails.status] ?? selectedDetails.status}
                  </span>
                </div>
              </div>
              <IconButton
                label="Fechar"
                variant="plain"
                size="xs"
                onClick={() => setSelectedDetails(null)}
              >
                ×
              </IconButton>
            </header>

            <div className="overflow-y-auto px-6 pb-3 pt-1 max-500:px-4">
              {readOnlyStatuses.has(selectedDetails.status) && (
                <div className={sectionClass}>
                  <div className="rounded-lg border border-surface-high bg-surface-low px-4 py-3 text-[13px] text-on-surface-variant">
                    Esta reserva está em status{' '}
                    <strong className="text-on-surface">
                      {statusLabels[selectedDetails.status]}
                    </strong>{' '}
                    e permite apenas consulta de leitura (RNG-4).
                  </div>
                </div>
              )}

              <div className={sectionClass}>
                <h3 className={sectionTitleClass}>Informações principais</h3>
                <div className="grid grid-cols-2 gap-3 max-500:grid-cols-1">
                  <div className="rounded-lg border border-surface-high bg-surface-low px-3.5 py-2.5">
                    <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-outline">
                      Quadra
                    </span>
                    <strong className="text-[14px] text-on-surface">
                      {selectedDetails.quadra.nome}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-surface-high bg-surface-low px-3.5 py-2.5">
                    <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-outline">
                      Praticante
                    </span>
                    <strong className="text-[14px] text-on-surface">
                      {selectedDetails.praticante
                        ? `${selectedDetails.praticante.nome} (@${selectedDetails.praticante.nomeUsuario})`
                        : 'Não informado'}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-surface-high bg-surface-low px-3.5 py-2.5">
                    <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-outline">
                      Data e horário
                    </span>
                    <strong className="text-[14px] text-on-surface">
                      {formatDate(selectedDetails.inicio)} ·{' '}
                      {formatTimeRange(selectedDetails.inicio, selectedDetails.fim)}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-surface-high bg-surface-low px-3.5 py-2.5">
                    <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-outline">
                      Valor total
                    </span>
                    <strong className="text-[14px] text-on-surface">
                      {formatCurrency(selectedDetails.valorTotal)}
                    </strong>
                  </div>
                  {selectedDetails.justificativa && (
                    <div className="col-span-2 rounded-lg border border-error/20 bg-error-container/50 px-3.5 py-2.5 max-500:col-span-1">
                      <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-on-error-container">
                        Justificativa registrada
                      </span>
                      <strong className="text-[14px] text-on-error-container">
                        {selectedDetails.justificativa}
                      </strong>
                    </div>
                  )}
                </div>
              </div>

              <div className={sectionClass}>
                <h3 className={sectionTitleClass}>Histórico de mudanças de status (RNG-7)</h3>
                {selectedDetails.historicos.length === 0 ? (
                  <div className="rounded-lg border border-surface-high bg-surface-low p-3 text-[13px] text-on-surface-variant">
                    Nenhum evento de histórico registrado.
                  </div>
                ) : (
                  <ul className="m-0 grid list-none gap-2.5 p-0">
                    {selectedDetails.historicos.map((item) => (
                      <li
                        key={item.id}
                        className="grid gap-1 rounded-lg border border-surface-high bg-surface-low px-4 py-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <strong className="text-[13px] font-semibold text-on-surface">
                            {item.statusAnterior
                              ? `${statusLabels[item.statusAnterior] ?? item.statusAnterior} → `
                              : ''}
                            {statusLabels[item.statusNovo] ?? item.statusNovo}
                          </strong>
                          <span className="text-[12px] text-outline">
                            {formatDateTime(item.criadoEm)}
                          </span>
                        </div>
                        {item.observacao && (
                          <p className="m-0 text-[13px] text-on-surface-variant">
                            {item.observacao}
                          </p>
                        )}
                        <small className="text-[12px] text-outline">
                          Responsável:{' '}
                          {item.usuarioResponsavel
                            ? `${item.usuarioResponsavel.nome} (@${item.usuarioResponsavel.nomeUsuario})`
                            : 'Sistema'}
                        </small>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className={sectionClass}>
                <h3 className={sectionTitleClass}>Transações financeiras (Gateway simulado)</h3>
                {selectedDetails.transacoes.length === 0 ? (
                  <div className="rounded-lg border border-surface-high bg-surface-low p-3 text-[13px] text-on-surface-variant">
                    Nenhuma transação financeira registrada para esta reserva.
                  </div>
                ) : (
                  <ul className="m-0 grid list-none gap-2.5 p-0">
                    {selectedDetails.transacoes.map((tx) => (
                      <li
                        key={tx.id}
                        className="grid gap-1 rounded-lg border border-surface-high bg-surface-low px-4 py-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <strong className="text-[13px] font-semibold text-on-surface">
                            {tx.tipo === 'REEMBOLSO' ? 'Reembolso integral' : 'Pagamento'} ·{' '}
                            {formatCurrency(tx.valor)}
                          </strong>
                          <span className="text-[12px] text-outline">
                            {formatDateTime(tx.criadoEm)}
                          </span>
                        </div>
                        <small className="text-[12px] text-on-surface-variant">
                          Status: <strong>{tx.status}</strong> · Código gateway:{' '}
                          <code className="rounded bg-surface-container-high px-1.5 py-0.5 text-[11px] text-on-surface">
                            {tx.gatewayTxId}
                          </code>
                        </small>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className={sectionClass}>
                <h3 className={sectionTitleClass}>Notificações registradas ao praticante (U.02)</h3>
                {selectedDetails.notificacoes.length === 0 ? (
                  <div className="rounded-lg border border-surface-high bg-surface-low p-3 text-[13px] text-on-surface-variant">
                    Nenhuma notificação disparada para esta reserva até o momento.
                  </div>
                ) : (
                  <ul className="m-0 grid list-none gap-2.5 p-0">
                    {selectedDetails.notificacoes.map((notif) => (
                      <li
                        key={notif.id}
                        className="grid gap-1 rounded-lg border border-surface-high bg-surface-low px-4 py-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <strong className="text-[13px] font-semibold text-on-surface">
                            {notif.titulo}
                          </strong>
                          <span className="text-[12px] text-outline">
                            {formatDateTime(notif.criadoEm)}
                          </span>
                        </div>
                        <p className="m-0 text-[13px] text-on-surface-variant">{notif.mensagem}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-high bg-surface-low px-6 py-4 max-500:px-4">
              <span className="text-[12px] text-on-surface-variant">
                Criada em {formatDateTime(selectedDetails.criadoEm)}
              </span>
              <div className="flex flex-wrap gap-2">
                {selectedDetails.status === 'AGUARDANDO_CONFIRMACAO' && (
                  <>
                    <Button
                      variant="dangerSolid"
                      size="sm"
                      disabled={busy}
                      onClick={() => openActionModal('recusar', selectedDetails)}
                    >
                      Recusar
                    </Button>
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() => void handleConfirm(selectedDetails)}
                    >
                      Confirmar reserva
                    </Button>
                  </>
                )}
                {(selectedDetails.status === 'CONFIRMADA' ||
                  selectedDetails.status === 'AGUARDANDO_PAGAMENTO') && (
                  <Button
                    variant="dangerSolid"
                    size="sm"
                    disabled={busy}
                    onClick={() => openActionModal('cancelar', selectedDetails)}
                  >
                    Cancelar reserva
                  </Button>
                )}
                <Button variant="subtle" size="sm" onClick={() => setSelectedDetails(null)}>
                  Fechar
                </Button>
              </div>
            </footer>
          </section>
        </div>
      )}
    </div>
  )
}
