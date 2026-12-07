import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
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
import { useModalBehavior } from '../hooks/useModalBehavior'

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
  EXPIRADA: 'Expirada',
}

const statusShortLabels: Record<string, string> = {
  AGUARDANDO_PAGAMENTO: 'A pagar',
  AGUARDANDO_CONFIRMACAO: 'A confirmar',
  CONFIRMADA: 'Confirmada',
  RECUSADA: 'Recusada',
  CANCELADA: 'Cancelada',
  CONCLUIDA: 'Concluída',
  EXPIRADA: 'Expirada',
}

const statusBadgeClass: Record<string, string> = {
  AGUARDANDO_CONFIRMACAO: 'bg-secondary-container text-on-secondary-container',
  CONFIRMADA: 'bg-primary/10 text-primary',
  AGUARDANDO_PAGAMENTO: 'bg-tertiary-container/40 text-on-tertiary-container',
  CONCLUIDA: 'bg-surface-container-high text-on-surface-variant',
  RECUSADA: 'bg-error-container text-on-error-container',
  CANCELADA: 'bg-error-container text-on-error-container',
  EXPIRADA: 'bg-surface-container-high text-on-surface-variant',
}

function StatusBadge({ status, compact = false }: { status: string; compact?: boolean }) {
  const fullLabel = statusLabels[status] ?? status
  const displayLabel = compact ? (statusShortLabels[status] ?? fullLabel) : fullLabel
  return (
    <span
      title={fullLabel}
      aria-label={fullLabel}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${
        statusBadgeClass[status] ?? 'bg-surface-container-high text-on-surface-variant'
      }`}
    >
      <i className="h-1.5 w-1.5 flex-none rounded-full bg-current" />
      {displayLabel}
    </span>
  )
}

function SelectionCheckbox({
  checked,
  indeterminate = false,
  onChange,
  label,
  compact = false,
}: {
  checked: boolean
  indeterminate?: boolean
  onChange: () => void
  label: string
  compact?: boolean
}) {
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate
  }, [indeterminate])

  return (
    <label
      className={`inline-flex cursor-pointer items-center justify-center rounded-md transition hover:bg-surface-container ${
        compact ? 'h-8 w-8' : 'min-h-11 min-w-11'
      }`}
    >
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        aria-label={label}
        className={`cursor-pointer accent-primary ${compact ? 'h-4 w-4' : 'h-5 w-5'}`}
      />
    </label>
  )
}

type IconProps = { className?: string }

function RefreshIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" focusable="false">
      <path d="M20 11a8 8 0 1 0-2.3 5.7" />
      <path d="M20 4v7h-7" />
    </svg>
  )
}

function ClockIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className={className} aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}

function CheckIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" focusable="false">
      <path d="m4.5 12.5 5 5 10-11" />
    </svg>
  )
}

function AlertIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className={className} aria-hidden="true" focusable="false">
      <path d="M12 4 2.8 20h18.4L12 4Z" />
      <path d="M12 10v5" />
      <path d="M12 17.8v.2" />
    </svg>
  )
}

function CloseIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className={className} aria-hidden="true" focusable="false">
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  )
}

function CancelIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className={className} aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" />
      <path d="m5.6 5.6 12.8 12.8" />
    </svg>
  )
}

function DetailsIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" focusable="false">
      <rect x="4" y="3" width="16" height="18" rx="2.5" />
      <path d="M8.5 8h7M8.5 12h7M8.5 16h4" />
    </svg>
  )
}

const noticeKindClass = {
  success: 'border-primary/20 bg-primary/10 text-on-primary-container',
  error: 'border-error/20 bg-error-container text-on-error-container',
}

const transactionStatusLabels: Record<string, string> = {
  APROVADO: 'Aprovado',
  REEMBOLSADO: 'Reembolsado',
  PENDENTE: 'Pendente',
  RECUSADO: 'Recusado',
  CANCELADO: 'Cancelado',
}

const readOnlyStatuses = new Set(['CONCLUIDA', 'CANCELADA', 'RECUSADA', 'EXPIRADA'])
const PAGE_SIZE = 20
const sectionClass = 'border-b border-surface-high py-5 last:border-b-0'
const sectionTitleClass =
  'mb-3 mt-0 font-display text-[16px] font-semibold leading-[24px] text-tertiary'
const tdClass =
  'h-[68px] border-t border-surface-high px-3 text-[13px] text-on-surface-variant first:pl-5 last:pr-5'
const thClass =
  'h-11 whitespace-nowrap px-3 text-[11px] font-bold uppercase tracking-[0.08em] text-on-surface-variant first:pl-5 last:pr-5'
const selectThClass = 'h-11 w-10 py-2 pl-4 pr-1 text-center'
const selectTdClass = 'h-[68px] w-10 border-t border-surface-high py-2 pl-4 pr-1 text-center'

const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

function formatCurrency(value: string | number): string {
  return currencyFormatter.format(Number(value))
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

function reservaPaga(reserva: Reservation): boolean {
  return (
    reserva.status === 'CONFIRMADA' ||
    reserva.status === 'AGUARDANDO_CONFIRMACAO' ||
    reserva.transacoes.some((transacao) => transacao.tipo === 'PAGAMENTO')
  )
}

export function OwnerReservations({
  user,
  courts,
  onPendingCountChange,
}: OwnerReservationsProps) {
  const [reservas, setReservas] = useState<Reservation[]>([])
  const [summary, setSummary] = useState({ total: 0, pendentes: 0, confirmadas: 0 })
  const [summaryLoaded, setSummaryLoaded] = useState(false)
  const [quadraFilter, setQuadraFilter] = useState('TODAS')
  const [statusFilter, setStatusFilter] = useState('TODOS')
  const [dataInicio, setDataInicio] = useState('')
  const [dataFim, setDataFim] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ text: string; kind: 'success' | 'error' } | null>(null)

  const [selectedDetails, setSelectedDetails] = useState<Reservation | null>(null)
  const [actionModal, setActionModal] = useState<{
    kind: 'confirmar' | 'recusar' | 'cancelar'
    reservas: Reservation[]
  } | null>(null)
  const [justificativa, setJustificativa] = useState('')
  const [modalError, setModalError] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [bulkProgress, setBulkProgress] = useState<{
    done: number
    total: number
    atual: number
  } | null>(null)
  const [bulkFailures, setBulkFailures] = useState<{
    kind: 'confirmar' | 'recusar'
    falhas: { reserva: Reservation; motivo: string }[]
  } | null>(null)
  const actionModalRef = useRef<HTMLElement>(null)
  const detailsModalRef = useRef<HTMLElement>(null)
  const justificativaRef = useRef<HTMLTextAreaElement>(null)
  const noticeRef = useRef<HTMLDivElement>(null)
  const draftsRef = useRef<Map<string, string>>(new Map())
  const abortRef = useRef(false)

  useModalBehavior(
    actionModalRef,
    actionModal !== null,
    closeActionModal,
    busy,
    'button[type="submit"]',
  )
  useModalBehavior(detailsModalRef, selectedDetails !== null, () => setSelectedDetails(null))

  useEffect(() => {
    if (!notice) return
    noticeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    noticeRef.current?.focus()
  }, [notice])

  const hasActiveFilters =
    quadraFilter !== 'TODAS' || statusFilter !== 'TODOS' || dataInicio !== '' || dataFim !== ''

  const loadSummary = useCallback(async () => {
    try {
      const todas = await request<Reservation[]>(`/api/reservas?proprietarioId=${user.id}`)
      const pendentes = todas.filter((r) => r.status === 'AGUARDANDO_CONFIRMACAO').length
      const confirmadas = todas.filter((r) => r.status === 'CONFIRMADA').length
      setSummary({ total: todas.length, pendentes, confirmadas })
      setSummaryLoaded(true)
      onPendingCountChange?.(pendentes)
    } catch {
      // resumo atualizado na consulta principal
    }
  }, [user.id, onPendingCountChange])

  const refresh = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    setSelectedIds(new Set())
    setPage(1)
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
        setSummaryLoaded(true)
        onPendingCountChange?.(pendentes)
      } else {
        void loadSummary()
      }
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : 'Não foi possível carregar as reservas.',
      )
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

  function chaveDoLote(reservas: Reservation[]) {
    return reservas
      .map((reserva) => reserva.id)
      .sort((a, b) => a - b)
      .join(',')
  }

  function openActionModal(
    kind: 'confirmar' | 'recusar' | 'cancelar',
    reserva: Reservation | Reservation[],
  ) {
    const reservasAlvo = Array.isArray(reserva) ? reserva : [reserva]
    setSelectedDetails(null)
    setModalError(null)
    setJustificativa(draftsRef.current.get(chaveDoLote(reservasAlvo)) ?? '')
    setActionModal({ kind, reservas: reservasAlvo })
  }

  function closeActionModal() {
    if (busy || !actionModal) return
    const chave = chaveDoLote(actionModal.reservas)
    if (justificativa.trim()) draftsRef.current.set(chave, justificativa)
    setActionModal(null)
  }

  function endpointFor(kind: 'confirmar' | 'recusar' | 'cancelar', id: number) {
    return kind === 'recusar'
      ? `/api/reservas/${id}/recusar`
      : kind === 'cancelar'
        ? `/api/reservas/${id}/cancelar`
        : `/api/reservas/${id}/confirmar`
  }

  async function handleSubmitAction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!actionModal) return

    const textoLimpo = justificativa.trim()
    if (actionModal.kind !== 'confirmar' && !textoLimpo) {
      setModalError('Informe a justificativa obrigatória.')
      justificativaRef.current?.focus()
      return
    }

    const { kind, reservas: alvo } = actionModal
    const body = JSON.stringify(
      kind === 'confirmar'
        ? { proprietarioId: user.id }
        : { proprietarioId: user.id, justificativa: textoLimpo },
    )

    setBusy(true)
    setModalError(null)
    setNotice(null)
    try {
      if (alvo.length === 1) {
        const result = await request<ReservationActionResponse>(endpointFor(kind, alvo[0].id), {
          method: 'PATCH',
          body,
        })

        draftsRef.current.delete(chaveDoLote(alvo))
        setActionModal(null)
        setJustificativa('')
        setSelectedIds(new Set())
        setNotice({
          text:
            kind === 'confirmar'
              ? alvo[0].praticante
                ? `${result.mensagem} Notificação registrada para o praticante.`
                : `${result.mensagem} Esta reserva não tem praticante vinculado; nenhuma notificação foi enviada.`
              : result.mensagem,
          kind: 'success',
        })
        await refresh()
        return
      }

      const falhas: { reserva: Reservation; motivo: string }[] = []
      let sucessos = 0
      abortRef.current = false
      for (let i = 0; i < alvo.length; i++) {
        if (abortRef.current) break
        setBulkProgress({ done: i, total: alvo.length, atual: alvo[i].id })
        try {
          await request(endpointFor(kind, alvo[i].id), { method: 'PATCH', body })
          sucessos += 1
        } catch (error) {
          falhas.push({
            reserva: alvo[i],
            motivo: error instanceof Error ? error.message : 'Erro ao processar a reserva.',
          })
        }
      }
      const interrompido = abortRef.current
      abortRef.current = false

      if (falhas.length === 0) draftsRef.current.delete(chaveDoLote(alvo))
      setActionModal(null)
      setJustificativa('')
      setSelectedIds(new Set())
      setBulkFailures(falhas.length > 0 && kind !== 'cancelar' ? { kind, falhas } : null)
      setNotice(
        falhas.length === 0 && !interrompido
          ? {
              text: `${sucessos} ${
                sucessos === 1
                  ? kind === 'confirmar'
                    ? 'reserva confirmada'
                    : 'reserva recusada'
                  : kind === 'confirmar'
                    ? 'reservas confirmadas'
                    : 'reservas recusadas'
              } com sucesso.`,
              kind: 'success',
            }
          : {
              text: `${sucessos} de ${alvo.length} concluídas. ${
                interrompido
                  ? 'Processamento interrompido.'
                  : `${falhas.length} falharam - veja os detalhes abaixo.`
              }`,
              kind: 'error',
            },
      )
      await refresh()
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : 'Não foi possível concluir a operação.',
      )
    } finally {
      setBusy(false)
      setBulkProgress(null)
    }
  }

  const modalReservaPaga = actionModal !== null && actionModal.reservas.some(reservaPaga)

  const modalSingular = actionModal?.reservas.length === 1 ? actionModal.reservas[0] : null
  const modalTotal =
    actionModal?.reservas.reduce((total, reserva) => total + Number(reserva.valorTotal), 0) ?? 0

  const rows = reservas.map((reserva) => ({
    reserva,
    podeConfirmar: reserva.status === 'AGUARDANDO_CONFIRMACAO',
    podeRecusar: reserva.status === 'AGUARDANDO_CONFIRMACAO',
    podeCancelar:
      reserva.status === 'CONFIRMADA' || reserva.status === 'AGUARDANDO_PAGAMENTO',
  }))

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const paginaAtual = Math.min(page, totalPages)
  const pageRows = rows.slice((paginaAtual - 1) * PAGE_SIZE, paginaAtual * PAGE_SIZE)

  const pendingReservas = reservas.filter(
    (reserva) => reserva.status === 'AGUARDANDO_CONFIRMACAO',
  )
  const selectedReservas = pendingReservas.filter((reserva) => selectedIds.has(reserva.id))
  const allPendingSelected =
    pendingReservas.length > 0 && selectedReservas.length === pendingReservas.length
  const somePendingSelected = selectedReservas.length > 0 && !allPendingSelected
  const showSelection = pendingReservas.length > 0

  function toggleSelection(id: number) {
    setSelectedIds((atual) => {
      const proximo = new Set(atual)
      if (proximo.has(id)) proximo.delete(id)
      else proximo.add(id)
      return proximo
    })
  }

  function toggleAllPending() {
    setSelectedIds((atual) => {
      const proximo = new Set(atual)
      if (allPendingSelected) pendingReservas.forEach((reserva) => proximo.delete(reserva.id))
      else pendingReservas.forEach((reserva) => proximo.add(reserva.id))
      return proximo
    })
  }

  const loadingContent = (
    <span className="text-[14px] text-on-surface-variant">Carregando reservas…</span>
  )

  const emptyContent = (
    <>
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
    </>
  )

  const errorContent = (
    <>
      <span className="mx-auto mb-2 grid h-12 w-12 place-items-center rounded-full bg-error-container text-on-error-container">
        <AlertIcon className="h-5 w-5" />
      </span>
      <strong className="block text-[15px] font-semibold text-on-surface">
        Não foi possível carregar as reservas
      </strong>
      <span className="mt-1 block text-[13px] text-on-surface-variant">{loadError}</span>
      <Button size="sm" className="mx-auto mt-4" onClick={() => void refresh()}>
        Tentar novamente
      </Button>
    </>
  )

  return (
    <div
      className={`mx-auto max-w-container px-10 pb-16 pt-10 max-1050:px-6 max-1050:py-8 max-760:px-5 max-760:pt-6 ${
        selectedReservas.length > 0 ? 'max-1050:pb-32' : 'max-760:pb-12'
      }`}
    >
      <div className="mb-8 flex items-end justify-between gap-6 max-760:items-start max-760:gap-4 max-500:block">
        <div>
          <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
            Reservas das quadras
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
          onClick={() => {
            setNotice(null)
            void refresh()
          }}
          disabled={loading || busy}
          className="max-760:whitespace-nowrap max-500:mt-4"
        >
          <RefreshIcon /> Atualizar lista
        </Button>
      </div>

      {notice && (
        <div
          ref={noticeRef}
          tabIndex={-1}
          className={`mb-6 flex items-center gap-3 rounded-lg border px-4 py-3 text-[14px] font-medium shadow-ambient outline-none ${noticeKindClass[notice.kind]}`}
          role={notice.kind === 'error' ? 'alert' : 'status'}
        >
          {notice.kind === 'success' ? (
            <CheckIcon className="h-4 w-4" />
          ) : (
            <AlertIcon className="h-4 w-4" />
          )}
          <span>{notice.text}</span>
          <button
            type="button"
            className="ml-auto grid h-11 w-11 place-items-center rounded-full text-inherit opacity-70 transition hover:opacity-100"
            onClick={() => setNotice(null)}
            aria-label="Fechar aviso"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
      )}

      {bulkFailures && bulkFailures.falhas.length > 0 && (
        <div
          className="mb-6 rounded-lg border border-error/20 bg-error-container px-4 py-3 text-[13px] text-on-error-container"
          role="alert"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <strong>
              Falha ao {bulkFailures.kind === 'confirmar' ? 'confirmar' : 'recusar'}{' '}
              {bulkFailures.falhas.length}{' '}
              {bulkFailures.falhas.length === 1 ? 'reserva' : 'reservas'}
            </strong>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  openActionModal(
                    bulkFailures.kind,
                    bulkFailures.falhas.map((falha) => falha.reserva),
                  )
                }}
              >
                Tentar novamente
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setBulkFailures(null)}>
                Dispensar
              </Button>
            </div>
          </div>
          <ul className="m-0 mt-2 grid list-none gap-1 p-0">
            {bulkFailures.falhas.map((falha) => (
              <li key={falha.reserva.id}>
                Reserva #{falha.reserva.id} - {falha.reserva.quadra.nome}: {falha.motivo}
              </li>
            ))}
          </ul>
        </div>
      )}

      <section
        className="mb-6 grid grid-cols-3 gap-4 max-760:gap-3 max-500:grid-cols-1"
        aria-label="Resumo das reservas"
        aria-busy={!summaryLoaded}
      >
        <button
          type="button"
          onClick={clearFilters}
          title="Limpar todos os filtros"
          aria-pressed={!hasActiveFilters}
          className={`grid grid-cols-[48px_1fr_auto] items-center gap-4 rounded-lg border bg-surface-lowest p-5 text-left shadow-ambient transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lift max-1050:grid-cols-[44px_1fr] max-760:grid-cols-[40px_1fr] max-760:gap-3 max-760:p-4 max-500:grid-cols-[44px_1fr_auto] ${
            hasActiveFilters ? 'border-surface-high' : 'border-primary ring-2 ring-primary/20'
          }`}
        >
          <div className="grid h-12 w-12 place-items-center rounded-lg bg-primary/10 text-primary max-1050:h-11 max-1050:w-11 max-760:h-10 max-760:w-10 max-500:h-11 max-500:w-11">
            <CalendarIcon className="h-5 w-5" />
          </div>
          <div className="grid gap-1">
            <span className="text-[13px] font-medium text-on-surface-variant max-760:text-[12px]">
              Total de reservas
            </span>
            <strong className="font-display text-headline-md text-on-surface max-760:text-[22px]">
              {summaryLoaded ? summary.total : '…'}
            </strong>
          </div>
          <small className="self-end text-right text-[11px] font-medium text-on-surface-variant max-1050:hidden max-500:block">
            em suas quadras
          </small>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('AGUARDANDO_CONFIRMACAO')}
          title="Filtrar reservas aguardando confirmação"
          aria-pressed={statusFilter === 'AGUARDANDO_CONFIRMACAO'}
          className={`grid grid-cols-[48px_1fr_auto] items-center gap-4 rounded-lg border bg-surface-lowest p-5 text-left shadow-ambient transition hover:-translate-y-0.5 hover:border-secondary hover:shadow-lift max-1050:grid-cols-[44px_1fr] max-760:grid-cols-[40px_1fr] max-760:gap-3 max-760:p-4 max-500:grid-cols-[44px_1fr_auto] ${
            statusFilter === 'AGUARDANDO_CONFIRMACAO'
              ? 'border-secondary ring-2 ring-secondary/20'
              : 'border-surface-high'
          }`}
        >
          <div className="grid h-12 w-12 place-items-center rounded-lg bg-secondary-container text-[20px] text-on-secondary-container max-1050:h-11 max-1050:w-11 max-760:h-10 max-760:w-10 max-760:text-[18px] max-500:h-11 max-500:w-11">
            <ClockIcon className="h-5 w-5" />
          </div>
          <div className="grid gap-1">
            <span className="text-[13px] font-medium text-on-surface-variant max-760:text-[12px]">
              Aguardando confirmação
            </span>
            <strong className="font-display text-headline-md text-on-surface max-760:text-[22px]">
              {summaryLoaded ? summary.pendentes : '…'}
            </strong>
          </div>
          <small className="self-end text-right text-[11px] font-medium text-on-surface-variant max-1050:hidden max-500:block">
            ação necessária
          </small>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('CONFIRMADA')}
          title="Filtrar reservas confirmadas"
          aria-pressed={statusFilter === 'CONFIRMADA'}
          className={`grid grid-cols-[48px_1fr_auto] items-center gap-4 rounded-lg border bg-surface-lowest p-5 text-left shadow-ambient transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lift max-1050:grid-cols-[44px_1fr] max-760:grid-cols-[40px_1fr] max-760:gap-3 max-760:p-4 max-500:grid-cols-[44px_1fr_auto] ${
            statusFilter === 'CONFIRMADA'
              ? 'border-primary ring-2 ring-primary/20'
              : 'border-surface-high'
          }`}
        >
          <div className="grid h-12 w-12 place-items-center rounded-lg bg-primary-container/40 text-[20px] text-on-primary-container max-1050:h-11 max-1050:w-11 max-760:h-10 max-760:w-10 max-760:text-[18px] max-500:h-11 max-500:w-11">
            <CheckIcon className="h-5 w-5" />
          </div>
          <div className="grid gap-1">
            <span className="text-[13px] font-medium text-on-surface-variant max-760:text-[12px]">
              Confirmadas
            </span>
            <strong className="font-display text-headline-md text-on-surface max-760:text-[22px]">
              {summaryLoaded ? summary.confirmadas : '…'}
            </strong>
          </div>
          <small className="self-end text-right text-[11px] font-medium text-on-surface-variant max-1050:hidden max-500:block">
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
              <CloseIcon /> Limpar filtros
            </Button>
          )}
        </div>

        <details className="border-t border-surface-high px-6 py-3 text-[13px] text-on-surface-variant max-760:px-5">
          <summary className="cursor-pointer font-medium text-on-surface">
            Ajuda: status das reservas e reembolsos
          </summary>
          <dl className="m-0 mt-2 grid gap-1.5">
            <div>
              <dt className="inline font-semibold text-on-surface">Aguardando confirmação:</dt>{' '}
              <dd className="m-0 inline">
                o praticante reservou e aguarda sua aprovação; recusar devolve o valor integral.
              </dd>
            </div>
            <div>
              <dt className="inline font-semibold text-on-surface">Aguardando pagamento:</dt>{' '}
              <dd className="m-0 inline">
                o horário está reservado, mas o pagamento ainda não foi confirmado; cancelar não
                gera reembolso.
              </dd>
            </div>
            <div>
              <dt className="inline font-semibold text-on-surface">Confirmada:</dt>{' '}
              <dd className="m-0 inline">
                o horário está garantido; cancelar gera reembolso integral simulado.
              </dd>
            </div>
            <div>
              <dt className="inline font-semibold text-on-surface">Recusada / Cancelada:</dt>{' '}
              <dd className="m-0 inline">
                encerradas; apenas consulta. O horário volta a ficar disponível.
              </dd>
            </div>
            <div>
              <dt className="inline font-semibold text-on-surface">Concluída:</dt>{' '}
              <dd className="m-0 inline">o horário já passou; apenas consulta.</dd>
            </div>
          </dl>
        </details>

        <div className="flex flex-wrap items-center gap-3 border-y border-surface-high bg-surface-low px-6 py-4 max-760:px-5">
          <label className="flex items-center gap-2 text-[13px] font-medium text-on-surface-variant">
            <span>Quadra:</span>
            <Select
              controlSize="sm"
              aria-label="Filtrar por quadra"
              className="w-auto min-w-[180px]"
              value={quadraFilter}
              onChange={(event) => {
                setQuadraFilter(event.target.value)
                setNotice(null)
              }}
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
              onChange={(event) => {
                setStatusFilter(event.target.value)
                setNotice(null)
              }}
            >
              <option value="TODOS">Todos os status</option>
              <option value="AGUARDANDO_CONFIRMACAO">Aguardando confirmação</option>
              <option value="CONFIRMADA">Confirmada</option>
              <option value="AGUARDANDO_PAGAMENTO">Aguardando pagamento</option>
              <option value="CONCLUIDA">Concluída</option>
              <option value="RECUSADA">Recusada</option>
              <option value="CANCELADA">Cancelada</option>
              <option value="EXPIRADA">Expirada</option>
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
              max={dataFim || undefined}
              onChange={(event) => {
                const value = event.target.value
                setNotice(null)
                setDataInicio(value)
                if (dataFim && value > dataFim) setDataFim(value)
              }}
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
              min={dataInicio || undefined}
              onChange={(event) => {
                const value = event.target.value
                setNotice(null)
                setDataFim(value)
                if (dataInicio && value < dataInicio) setDataInicio(value)
              }}
            />
          </label>
        </div>

        {selectedReservas.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 border-b border-surface-high bg-surface-lowest px-6 py-2 max-1050:fixed max-1050:inset-x-0 max-1050:bottom-0 max-1050:z-30 max-1050:border-t max-1050:border-surface-high max-1050:px-4 max-1050:pb-[max(0.5rem,env(safe-area-inset-bottom))] max-1050:shadow-lift">
            <span className="hidden max-1050:block">
              <SelectionCheckbox
                checked={allPendingSelected}
                indeterminate={somePendingSelected}
                onChange={toggleAllPending}
                label="Selecionar as reservas pendentes do filtro atual"
              />
            </span>
            <span className="text-[13px] font-medium text-on-surface" aria-live="polite">
              {selectedReservas.length}{' '}
              {selectedReservas.length === 1 ? 'selecionada' : 'selecionadas'} de{' '}
              {pendingReservas.length}{' '}
              {pendingReservas.length === 1 ? 'pendente' : 'pendentes'}
            </span>
            <div className="ml-auto flex flex-wrap gap-2">
              <Button
                size="md"
                disabled={busy || selectedReservas.length === 0}
                onClick={() => openActionModal('confirmar', selectedReservas)}
              >
                Confirmar
              </Button>
              <Button
                size="md"
                variant="dangerSolid"
                disabled={busy || selectedReservas.length === 0}
                onClick={() => openActionModal('recusar', selectedReservas)}
              >
                Recusar
              </Button>
              <Button size="md" variant="subtle" onClick={() => setSelectedIds(new Set())}>
                Limpar
              </Button>
            </div>
          </div>
        )}

        {loadError && rows.length > 0 && (
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-b border-error/20 bg-error-container px-6 py-3 text-[13px] text-on-error-container max-760:px-4"
            role="alert"
          >
            <span>Não foi possível atualizar a lista: {loadError}</span>
            <Button size="sm" variant="danger" onClick={() => void refresh()}>
              Tentar novamente
            </Button>
          </div>
        )}

        <div
          className={`overflow-x-auto max-1050:hidden ${loading ? 'opacity-60' : ''}`}
          aria-busy={loading}
        >
          <table className="w-full border-collapse text-left">
            <thead className="bg-surface-low">
              <tr>
                {showSelection && (
                  <th scope="col" className={selectThClass}>
                    <SelectionCheckbox
                      compact
                      checked={allPendingSelected}
                      indeterminate={somePendingSelected}
                      onChange={toggleAllPending}
                      label="Selecionar as reservas pendentes do filtro atual"
                    />
                  </th>
                )}
                <th scope="col" className={thClass}>
                  Quadra
                </th>
                <th scope="col" className={thClass}>
                  Praticante
                </th>
                <th scope="col" className={thClass}>
                  Data e horário
                </th>
                <th scope="col" className={thClass}>
                  Valor
                </th>
                <th scope="col" className={thClass}>
                  Status
                </th>
                <th scope="col" className={`${thClass} text-right`}>
                  Ações
                </th>
              </tr>
            </thead>
            <tbody>
              {loading && rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={showSelection ? 7 : 6}
                    className="h-[200px] border-t border-surface-high px-6 py-6 text-center"
                  >
                    {loadingContent}
                  </td>
                </tr>
              ) : loadError && rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={showSelection ? 7 : 6}
                    className="h-[200px] border-t border-surface-high px-6 py-6 text-center"
                  >
                    {errorContent}
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={showSelection ? 7 : 6}
                    className="h-[200px] border-t border-surface-high px-6 py-6 text-center"
                  >
                    {emptyContent}
                  </td>
                </tr>
              ) : (
                pageRows.map(({ reserva, podeConfirmar, podeRecusar, podeCancelar }) => (
                  <tr key={reserva.id} className="transition hover:bg-surface-low">
                    {showSelection && (
                      <td className={selectTdClass}>
                        {podeConfirmar ? (
                          <SelectionCheckbox
                            compact
                            checked={selectedIds.has(reserva.id)}
                            onChange={() => toggleSelection(reserva.id)}
                            label={`Selecionar reserva #${reserva.id}`}
                          />
                        ) : null}
                      </td>
                    )}
                    <td className={`${tdClass} max-w-[230px]`}>
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="hidden h-9 w-9 flex-none place-items-center rounded-lg bg-primary/10 text-primary xl:grid">
                          <CalendarIcon className="h-4 w-4" />
                        </div>
                        <div className="grid min-w-0 gap-0.5">
                          <strong
                            title={reserva.quadra.nome}
                            className="truncate text-[13px] font-semibold text-on-surface"
                          >
                            {reserva.quadra.nome}
                          </strong>
                          <span className="truncate text-[12px] text-on-surface-variant">
                            Confirmação{' '}
                            {reserva.quadra.modoConfirmacao === 'MANUAL'
                              ? 'manual'
                              : 'automática'}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className={`${tdClass} max-w-[165px]`}>
                      <div className="grid min-w-0 gap-0.5">
                        <strong
                          title={reserva.praticante?.nome ?? 'Praticante não informado'}
                          className="truncate text-[13px] font-semibold text-on-surface"
                        >
                          {reserva.praticante?.nome ?? 'Praticante não informado'}
                        </strong>
                        <span className="truncate text-[12px] text-on-surface-variant">
                          {reserva.praticante ? `@${reserva.praticante.nomeUsuario}` : '—'}
                        </span>
                      </div>
                    </td>
                    <td className={tdClass}>
                      <div className="grid gap-0.5 whitespace-nowrap">
                        <strong className="text-[13px] font-semibold text-on-surface">
                          {formatDate(reserva.inicio)}
                        </strong>
                        <span className="text-[12px] text-on-surface-variant">
                          {formatTimeRange(reserva.inicio, reserva.fim)}
                        </span>
                      </div>
                    </td>
                    <td className={tdClass}>
                      <strong className="whitespace-nowrap text-[13px] font-semibold text-on-surface">
                        {formatCurrency(reserva.valorTotal)}
                      </strong>
                    </td>
                    <td className={tdClass}>
                      <StatusBadge status={reserva.status} compact />
                    </td>
                    <td className={tdClass}>
                      <div className="flex justify-end gap-1">
                        {podeConfirmar && (
                          <IconButton
                            label={`Confirmar reserva #${reserva.id}`}
                            title="Confirmar reserva"
                            variant="ghost"
                            size="sm"
                            className="text-primary hover:border-primary/25 hover:bg-primary/10"
                            disabled={busy}
                            onClick={() => openActionModal('confirmar', reserva)}
                          >
                            <CheckIcon className="h-4 w-4" />
                          </IconButton>
                        )}
                        {podeRecusar && (
                          <IconButton
                            label={`Recusar reserva #${reserva.id}`}
                            title="Recusar reserva (reembolso integral)"
                            variant="danger"
                            size="sm"
                            disabled={busy}
                            onClick={() => openActionModal('recusar', reserva)}
                          >
                            <CloseIcon className="h-4 w-4" />
                          </IconButton>
                        )}
                        {podeCancelar && (
                          <IconButton
                            label={`Cancelar reserva #${reserva.id}`}
                            title="Cancelar reserva ativa"
                            variant="danger"
                            size="sm"
                            disabled={busy}
                            onClick={() => openActionModal('cancelar', reserva)}
                          >
                            <CancelIcon className="h-4 w-4" />
                          </IconButton>
                        )}
                        <IconButton
                          label={`Detalhes da reserva #${reserva.id}`}
                          title="Ver detalhes, histórico e notificações"
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedDetails(reserva)}
                        >
                          <DetailsIcon className="h-4 w-4" />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <ul
          className={`m-0 hidden list-none p-0 max-1050:block ${loading ? 'opacity-60' : ''}`}
          aria-busy={loading}
        >
          {loading && rows.length === 0 ? (
            <li className="grid h-[160px] place-items-center px-6 py-6 text-center">
              {loadingContent}
            </li>
          ) : loadError && rows.length === 0 ? (
            <li className="border-t border-surface-high px-6 py-10 text-center">{errorContent}</li>
          ) : rows.length === 0 ? (
            <li className="border-t border-surface-high px-6 py-10 text-center">{emptyContent}</li>
          ) : (
            pageRows.map(({ reserva, podeConfirmar, podeRecusar, podeCancelar }) => (
              <li
                key={reserva.id}
                className="grid gap-3 border-t border-surface-high px-4 py-4 first:border-t-0"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {podeConfirmar && (
                      <SelectionCheckbox
                        checked={selectedIds.has(reserva.id)}
                        onChange={() => toggleSelection(reserva.id)}
                        label={`Selecionar reserva #${reserva.id}`}
                      />
                    )}
                    <div className="grid h-10 w-10 flex-none place-items-center rounded-lg bg-primary/10 text-primary">
                      <CalendarIcon className="h-5 w-5" />
                    </div>
                    <div className="grid min-w-0 gap-0.5">
                      <strong className="truncate text-[14px] font-semibold text-on-surface">
                        {reserva.quadra.nome}
                      </strong>
                      <span className="truncate text-[12px] text-on-surface-variant">
                        {reserva.praticante?.nome ?? 'Praticante não informado'}
                        {reserva.praticante ? ` · @${reserva.praticante.nomeUsuario}` : ''}
                      </span>
                    </div>
                  </div>
                  <StatusBadge status={reserva.status} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-on-surface-variant">
                    {formatDate(reserva.inicio)} · {formatTimeRange(reserva.inicio, reserva.fim)}
                  </span>
                  <strong className="whitespace-nowrap text-[14px] font-semibold text-on-surface">
                    {formatCurrency(reserva.valorTotal)}
                  </strong>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {podeConfirmar && (
                    <Button
                      size="md"
                      className="flex-1"
                      disabled={busy}
                      onClick={() => openActionModal('confirmar', reserva)}
                    >
                      Confirmar
                    </Button>
                  )}
                  {podeRecusar && (
                    <Button
                      size="md"
                      variant="dangerSolid"
                      className="flex-1"
                      disabled={busy}
                      onClick={() => openActionModal('recusar', reserva)}
                    >
                      Recusar
                    </Button>
                  )}
                  {podeCancelar && (
                    <Button
                      size="md"
                      variant="dangerSolid"
                      className="flex-1"
                      disabled={busy}
                      onClick={() => openActionModal('cancelar', reserva)}
                    >
                      Cancelar
                    </Button>
                  )}
                  <Button
                    size="md"
                    variant="subtle"
                    className="flex-1"
                    onClick={() => setSelectedDetails(reserva)}
                  >
                    Detalhes
                  </Button>
                </div>
              </li>
            ))
          )}
        </ul>

        <footer className="flex min-h-[52px] flex-wrap items-center gap-2 border-t border-surface-high px-6 py-2 text-[12px] font-medium text-on-surface-variant max-760:px-5">
          <span>
            Exibindo <strong className="text-on-surface">{pageRows.length}</strong> de{' '}
            <strong className="text-on-surface">{rows.length}</strong> reservas
          </span>
          {totalPages > 1 && (
            <span className="flex items-center gap-2">
              <Button
                size="sm"
                variant="subtle"
                disabled={paginaAtual === 1}
                onClick={() => setPage(paginaAtual - 1)}
              >
                Anterior
              </Button>
              <span>
                Página {paginaAtual} de {totalPages}
              </span>
              <Button
                size="sm"
                variant="subtle"
                disabled={paginaAtual === totalPages}
                onClick={() => setPage(paginaAtual + 1)}
              >
                Próxima
              </Button>
            </span>
          )}
          <span className="ml-auto max-760:hidden">
            Gateway de pagamento e notificações operam em modo simulado
          </span>
        </footer>
      </section>

      {actionModal && (
        <div
          className="fixed inset-0 z-[40] flex items-center justify-center bg-inverse-surface/50 p-6 backdrop-blur-[2px] max-500:p-3"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeActionModal()
          }}
        >
          <section
            ref={actionModalRef}
            className="flex max-h-[min(90vh,900px)] w-[min(640px,100%)] flex-col overflow-hidden rounded-xl bg-surface-lowest shadow-modal max-500:max-h-[94vh]"
            role="dialog"
            aria-modal="true"
            aria-busy={busy}
            aria-labelledby="action-modal-title"
          >
            <header className="flex items-center justify-between border-b border-surface-high px-6 pb-4 pt-5 max-500:px-4">
              <div>
                <div
                  className={`mb-1 text-[11px] font-bold uppercase tracking-[0.14em] ${
                    actionModal.kind === 'confirmar' ? 'text-primary' : 'text-error'
                  }`}
                >
                  {actionModal.kind === 'recusar'
                    ? 'Recusa de reserva'
                    : actionModal.kind === 'cancelar'
                      ? 'Cancelamento de reserva'
                      : 'Confirmação de reserva'}
                </div>
                <h2 id="action-modal-title" className="m-0 font-display text-headline-md text-on-surface">
                  {actionModal.reservas.length === 1
                    ? `${
                        actionModal.kind === 'recusar'
                          ? 'Recusar'
                          : actionModal.kind === 'cancelar'
                            ? 'Cancelar'
                            : 'Confirmar'
                      } reserva #${actionModal.reservas[0].id}`
                    : `${
                        actionModal.kind === 'recusar' ? 'Recusar' : 'Confirmar'
                      } ${actionModal.reservas.length} reservas`}
                </h2>
              </div>
              <IconButton
                label="Fechar"
                variant="plain"
                size="md"
                disabled={busy}
                onClick={closeActionModal}
              >
                <CloseIcon className="h-5 w-5" />
              </IconButton>
            </header>

            <form className="flex min-h-0 flex-col" onSubmit={(event) => void handleSubmitAction(event)}>
              <div className="overflow-y-auto px-6 pb-3 pt-1 max-500:px-4">
                {modalError && actionModal.kind === 'confirmar' && (
                  <div
                    className="mt-3 flex items-center gap-3 rounded-lg border border-error/20 bg-error-container px-4 py-3 text-[13px] font-medium text-on-error-container"
                    role="alert"
                  >
                    <AlertIcon className="h-4 w-4" />
                    <span>{modalError}</span>
                  </div>
                )}
                <div className={sectionClass}>
                  <h3 className={sectionTitleClass}>
                    {modalSingular ? 'Resumo da reserva' : 'Reservas selecionadas'}
                  </h3>
                  {modalSingular ? (
                    <div className="grid grid-cols-2 gap-3 max-500:grid-cols-1">
                      <div className="rounded-lg border border-surface-high bg-surface-low px-3.5 py-2.5">
                        <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-on-surface-variant">
                          Quadra
                        </span>
                        <strong className="text-[14px] text-on-surface">
                          {modalSingular.quadra.nome}
                        </strong>
                      </div>
                      <div className="rounded-lg border border-surface-high bg-surface-low px-3.5 py-2.5">
                        <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-on-surface-variant">
                          Praticante
                        </span>
                        <strong className="text-[14px] text-on-surface">
                          {modalSingular.praticante?.nome ?? '—'}
                        </strong>
                      </div>
                      <div className="rounded-lg border border-surface-high bg-surface-low px-3.5 py-2.5">
                        <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-on-surface-variant">
                          Data e horário
                        </span>
                        <strong className="text-[14px] text-on-surface">
                          {formatDate(modalSingular.inicio)} ·{' '}
                          {formatTimeRange(modalSingular.inicio, modalSingular.fim)}
                        </strong>
                      </div>
                      <div className="rounded-lg border border-surface-high bg-surface-low px-3.5 py-2.5">
                        <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-on-surface-variant">
                          Valor da reserva
                        </span>
                        <strong className="text-[14px] text-on-surface">
                          {formatCurrency(modalSingular.valorTotal)}
                        </strong>
                      </div>
                    </div>
                  ) : (
                    <div className="grid gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-surface-high bg-surface-low px-3.5 py-2.5 text-[13px] text-on-surface-variant">
                        <span>
                          <strong className="text-on-surface">
                            {actionModal.reservas.length}
                          </strong>{' '}
                          {actionModal.reservas.length === 1 ? 'reserva' : 'reservas'}
                        </span>
                        <span>
                          Total{' '}
                          <strong className="text-on-surface">{formatCurrency(modalTotal)}</strong>
                        </span>
                      </div>
                      <ul className="m-0 grid max-h-[240px] list-none gap-1.5 overflow-y-auto p-0">
                        {actionModal.reservas.map((reserva) => {
                          const paga = reservaPaga(reserva)
                          return (
                            <li
                              key={reserva.id}
                              className="grid gap-1 rounded-lg border border-surface-high bg-surface-low px-3.5 py-2.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <strong className="text-[13px] font-semibold text-on-surface">
                                  #{reserva.id} · {reserva.quadra.nome}
                                </strong>
                                <span className="text-[12px] text-on-surface-variant">
                                  {formatDate(reserva.inicio)} ·{' '}
                                  {formatTimeRange(reserva.inicio, reserva.fim)}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-on-surface-variant">
                                <span>
                                  {reserva.praticante?.nome ?? 'Praticante não informado'}
                                  {reserva.praticante
                                    ? ` (@${reserva.praticante.nomeUsuario})`
                                    : ''}
                                </span>
                                <span className="flex items-center gap-2">
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                      paga
                                        ? 'bg-primary/10 text-primary'
                                        : 'bg-surface-container-high text-on-surface-variant'
                                    }`}
                                  >
                                    {paga ? 'Pago' : 'Sem pagamento'}
                                  </span>
                                  <strong className="text-[13px] text-on-surface">
                                    {formatCurrency(reserva.valorTotal)}
                                  </strong>
                                </span>
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  )}
                </div>

                <div className={sectionClass}>
                  {actionModal.kind === 'confirmar' ? (
                    <div className="rounded-lg border border-primary/20 bg-primary/10 px-4 py-3 text-[13px] leading-[20px] text-on-primary-container">
                      <strong>
                        {modalSingular
                          ? 'Reserva será confirmada:'
                          : `${actionModal.reservas.length} reservas serão confirmadas:`}
                      </strong>{' '}
                      {modalSingular
                        ? modalSingular.praticante
                          ? 'o horário ficará garantido na agenda da quadra e o praticante receberá uma notificação com a confirmação.'
                          : 'o horário ficará garantido na agenda da quadra.'
                        : 'os horários ficarão garantidos na agenda e os praticantes vinculados receberão uma notificação com a confirmação.'}
                    </div>
                  ) : (
                    <div className="rounded-lg border border-secondary/30 bg-secondary-container/60 px-4 py-3 text-[13px] leading-[20px] text-on-secondary-container">
                      {modalReservaPaga ? (
                        <>
                          <strong>Reembolso integral automático (simulado):</strong> ao confirmar
                          esta ação, o sistema registrará{' '}
                          {modalSingular
                            ? 'uma solicitação de reembolso integral de'
                            : 'solicitações de reembolso integral que somam'}{' '}
                          <strong>{formatCurrency(modalTotal)}</strong>{' '}
                          {modalSingular ? 'ao praticante' : 'aos praticantes'}, atualizará o
                          histórico e registrará{' '}
                          {modalSingular ? 'uma notificação' : 'notificações'} com a justificativa
                          informada.
                          {actionModal.kind === 'cancelar' &&
                            ' O horário também será liberado imediatamente para novas reservas.'}
                        </>
                      ) : (
                        <>
                          <strong>Cancelamento sem cobrança:</strong> esta reserva ainda aguarda
                          pagamento, portanto não há valor a reembolsar. O horário será liberado
                          imediatamente e o praticante será notificado com a justificativa
                          informada.
                        </>
                      )}
                    </div>
                  )}
                </div>

                {actionModal.kind !== 'confirmar' && (
                  <div className={sectionClass}>
                    <Field
                      label="Justificativa"
                      required
                      hint={
                        modalSingular
                          ? 'Campo obrigatório. Ficará registrado no histórico e será enviado na notificação ao praticante.'
                          : 'Campo obrigatório. A mesma justificativa será registrada no histórico de cada reserva e enviada nas notificações.'
                      }
                    >
                      <Textarea
                        ref={justificativaRef}
                        required
                        autoFocus
                        rows={3}
                        value={justificativa}
                        aria-invalid={modalError ? true : undefined}
                        aria-describedby={modalError ? 'justificativa-erro' : undefined}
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
                      {modalError && (
                        <span
                          id="justificativa-erro"
                          role="alert"
                          className="text-[12px] font-medium text-error"
                        >
                          {modalError}
                        </span>
                      )}
                    </Field>
                  </div>
                )}
              </div>

              <footer className="flex items-center justify-between gap-3 border-t border-surface-high bg-surface-low px-6 py-4 max-500:px-4">
                <span className="text-[12px] text-on-surface-variant">
                  {busy && bulkProgress ? (
                    <span role="status" aria-live="polite">
                      Processando reserva #{bulkProgress.atual} (
                      {Math.min(bulkProgress.done + 1, bulkProgress.total)} de{' '}
                      {bulkProgress.total})…
                    </span>
                  ) : actionModal.kind === 'confirmar' ? (
                    modalSingular ? (
                      modalSingular.praticante ? (
                        'O praticante será notificado.'
                      ) : (
                        'Sem praticante vinculado; nenhuma notificação será enviada.'
                      )
                    ) : (
                      'Os praticantes vinculados serão notificados.'
                    )
                  ) : (
                    <>
                      <b className="text-error">*</b> Campo obrigatório
                    </>
                  )}
                </span>
                <div className="flex gap-2">
                  {busy && bulkProgress && (
                    <Button
                      variant="subtle"
                      onClick={() => {
                        abortRef.current = true
                      }}
                    >
                      Parar
                    </Button>
                  )}
                  <Button variant="subtle" disabled={busy} onClick={closeActionModal}>
                    Voltar
                  </Button>
                  <Button
                    type="submit"
                    variant={actionModal.kind === 'confirmar' ? 'primary' : 'dangerSolid'}
                    disabled={busy}
                  >
                    {busy
                      ? bulkProgress
                        ? `Processando ${Math.min(bulkProgress.done + 1, bulkProgress.total)} de ${bulkProgress.total}…`
                        : 'Processando…'
                      : actionModal.kind === 'confirmar'
                        ? modalSingular
                          ? 'Confirmar reserva'
                          : `Confirmar ${actionModal.reservas.length} reservas`
                        : actionModal.kind === 'recusar'
                          ? modalSingular
                            ? 'Confirmar recusa e reembolsar'
                            : `Recusar ${actionModal.reservas.length} reservas`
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
            ref={detailsModalRef}
            className="flex max-h-[min(90vh,900px)] w-[min(680px,100%)] flex-col overflow-hidden rounded-xl bg-surface-lowest shadow-modal max-500:max-h-[94vh]"
            role="dialog"
            aria-modal="true"
            aria-busy={busy}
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
                  <StatusBadge status={selectedDetails.status} />
                </div>
              </div>
              <IconButton
                label="Fechar"
                variant="plain"
                size="md"
                onClick={() => setSelectedDetails(null)}
              >
                <CloseIcon className="h-5 w-5" />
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
                    e permite apenas consulta de leitura.
                  </div>
                </div>
              )}

              <div className={sectionClass}>
                <h3 className={sectionTitleClass}>Informações principais</h3>
                <div className="grid grid-cols-2 gap-3 max-500:grid-cols-1">
                  <div className="rounded-lg border border-surface-high bg-surface-low px-3.5 py-2.5">
                    <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-on-surface-variant">
                      Quadra
                    </span>
                    <strong className="text-[14px] text-on-surface">
                      {selectedDetails.quadra.nome}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-surface-high bg-surface-low px-3.5 py-2.5">
                    <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-on-surface-variant">
                      Praticante
                    </span>
                    <strong className="text-[14px] text-on-surface">
                      {selectedDetails.praticante
                        ? `${selectedDetails.praticante.nome} (@${selectedDetails.praticante.nomeUsuario})`
                        : 'Não informado'}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-surface-high bg-surface-low px-3.5 py-2.5">
                    <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-on-surface-variant">
                      Data e horário
                    </span>
                    <strong className="text-[14px] text-on-surface">
                      {formatDate(selectedDetails.inicio)} ·{' '}
                      {formatTimeRange(selectedDetails.inicio, selectedDetails.fim)}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-surface-high bg-surface-low px-3.5 py-2.5">
                    <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-on-surface-variant">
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
                <h3 className={sectionTitleClass}>Histórico de mudanças de status</h3>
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
                          <span className="text-[12px] text-on-surface-variant">
                            {formatDateTime(item.criadoEm)}
                          </span>
                        </div>
                        {item.observacao && (
                          <p className="m-0 text-[13px] text-on-surface-variant">
                            {item.observacao}
                          </p>
                        )}
                        <small className="text-[12px] text-on-surface-variant">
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
                          <span className="text-[12px] text-on-surface-variant">
                            {formatDateTime(tx.criadoEm)}
                          </span>
                        </div>
                        <small className="text-[12px] text-on-surface-variant">
                          Status:{' '}
                          <strong>{transactionStatusLabels[tx.status] ?? tx.status}</strong>
                        </small>
                        <details className="text-[12px] text-on-surface-variant">
                          <summary className="cursor-pointer">Detalhes técnicos</summary>
                          <span className="mt-1 block">
                            Código do gateway:{' '}
                            <code className="rounded bg-surface-container-high px-1.5 py-0.5 text-[11px] text-on-surface">
                              {tx.gatewayTxId}
                            </code>
                          </span>
                        </details>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className={sectionClass}>
                <h3 className={sectionTitleClass}>Notificações registradas ao praticante</h3>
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
                          <span className="text-[12px] text-on-surface-variant">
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
                      size="sm"
                      disabled={busy}
                      onClick={() => openActionModal('confirmar', selectedDetails)}
                    >
                      Confirmar reserva
                    </Button>
                    <Button
                      variant="dangerSolid"
                      size="sm"
                      disabled={busy}
                      onClick={() => openActionModal('recusar', selectedDetails)}
                    >
                      Recusar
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
