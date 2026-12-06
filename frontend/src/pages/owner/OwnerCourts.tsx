import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { request } from '../../lib/api'
import type { Court, CourtForm, Photo, Sport } from '../../types/models'
import { Button } from '../../components/Button'
import { Select } from '../../components/Select'
import { CourtIcon } from '../../components/Sidebar'
import {
  AlertIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
} from '../../components/Icons'
import { CourtsList, type CourtActionHandlers } from './CourtsTable'
import { ConfirmDialog, type ConfirmAction } from './ConfirmDialog'
import { CourtFormDialog } from './CourtFormDialog'
import { emptyForm, matchesQuery, parsePrice, toCourtForm } from './courts'

export type Notice = { text: string; kind: 'success' | 'error' }

type OwnerCourtsProps = {
  ownerId: number
  courts: Court[]
  sports: Sport[]
  loading: boolean
  summaryLoaded: boolean
  staleError: string | null
  notice: Notice | null
  onNoticeChange: (notice: Notice | null) => void
  onRefresh: (quiet?: boolean) => Promise<void>
}

const noticeKindClass = {
  success: 'border-primary/20 bg-primary/10 text-on-primary-container',
  error: 'border-error/20 bg-error-container text-on-error-container',
}

function CourtsSummary({
  total,
  active,
  pending,
  loaded,
}: {
  total: number
  active: number
  pending: number
  loaded: boolean
}) {
  const cards = [
    {
      label: 'Total de quadras',
      caption: 'no seu cadastro',
      value: total,
      icon: <CourtIcon className="h-5 w-5" />,
      iconClass: 'bg-primary/10 text-primary',
    },
    {
      label: 'Ativas',
      caption: 'visíveis no catálogo',
      value: active,
      icon: <CheckIcon />,
      iconClass: 'bg-primary-container/40 text-on-primary-container',
    },
    {
      label: 'Aguardando aprovação',
      caption: 'em análise',
      value: pending,
      icon: <ClockIcon />,
      iconClass: 'bg-secondary-container text-on-secondary-container',
    },
  ]

  return (
    <section
      className="mb-6 grid grid-cols-3 gap-4 max-760:gap-3 max-500:grid-cols-1"
      aria-label="Resumo das quadras"
      aria-busy={!loaded}
    >
      {cards.map((card) => (
        <article
          key={card.label}
          className="grid grid-cols-[48px_1fr_auto] items-center gap-4 rounded-lg border border-surface-high bg-surface-lowest p-5 shadow-ambient max-1050:grid-cols-[44px_1fr] max-760:grid-cols-[40px_1fr] max-760:gap-3 max-760:p-4 max-500:grid-cols-[44px_1fr_auto]"
        >
          <div
            className={`grid h-12 w-12 place-items-center rounded-lg max-1050:h-11 max-1050:w-11 max-760:h-10 max-760:w-10 max-500:h-11 max-500:w-11 ${card.iconClass}`}
          >
            {card.icon}
          </div>
          <div className="grid gap-1">
            <span className="text-[13px] font-medium text-on-surface-variant max-760:text-[12px]">
              {card.label}
            </span>
            <strong className="font-display text-headline-md text-on-surface max-760:text-[22px]">
              {loaded ? card.value : '…'}
            </strong>
          </div>
          <small className="self-end text-right text-[11px] font-medium text-on-surface-variant max-1050:hidden">
            {card.caption}
          </small>
        </article>
      ))}
    </section>
  )
}

export function OwnerCourts({
  ownerId,
  courts,
  sports,
  loading,
  summaryLoaded,
  staleError,
  notice,
  onNoticeChange,
  onRefresh,
}: OwnerCourtsProps) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('TODOS')
  const [form, setForm] = useState<CourtForm>(emptyForm)
  const [editing, setEditing] = useState<Court | null>(null)
  const [dialog, setDialog] = useState(false)
  const [busy, setBusy] = useState(false)
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const noticeRef = useRef<HTMLDivElement>(null)
  const funcionamentoOriginalRef = useRef<Record<string, string> | null>(null)

  useEffect(() => {
    if (!notice) return
    noticeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    noticeRef.current?.focus()
  }, [notice])

  const visible = useMemo(
    () =>
      courts.filter(
        (court) =>
          matchesQuery(court, query) &&
          (statusFilter === 'TODOS' || court.status === statusFilter),
      ),
    [courts, query, statusFilter],
  )
  const activeCount = courts.filter((court) => court.status === 'ATIVA').length
  const pendingCount = courts.filter((court) => court.status === 'PENDENTE_APROVACAO').length

  const courtsEmpty = (
    <>
      <span className="mx-auto mb-2 grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
        <CourtIcon className="h-6 w-6" />
      </span>
      <strong className="block text-[15px] font-semibold text-on-surface">
        {courts.length ? 'Nenhum resultado encontrado' : 'Você ainda não cadastrou quadras'}
      </strong>
      <span className="mt-1 block text-[13px] text-on-surface-variant">
        {courts.length
          ? 'Tente mudar a busca ou o filtro.'
          : 'Comece adicionando seu primeiro espaço esportivo.'}
      </span>
      {courts.length ? (
        <Button
          size="sm"
          variant="subtle"
          className="mx-auto mt-4"
          onClick={() => {
            setQuery('')
            setStatusFilter('TODOS')
          }}
        >
          Limpar filtros
        </Button>
      ) : (
        <Button size="sm" className="mx-auto mt-4" onClick={startCreate}>
          <PlusIcon /> Nova quadra
        </Button>
      )}
    </>
  )

  function startCreate() {
    setEditing(null)
    setForm(emptyForm)
    setFormError(null)
    funcionamentoOriginalRef.current = null
    setDialog(true)
  }

  function startEdit(court: Court) {
    setEditing(court)
    setForm(toCourtForm(court))
    setFormError(null)
    funcionamentoOriginalRef.current = court.funcionamento ?? null
    setDialog(true)
  }

  function requestCloseDialog() {
    if (!busy) setDialog(false)
  }

  function update<K extends keyof CourtForm>(key: K, value: CourtForm[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function toggleSport(id: number) {
    update(
      'sportIds',
      form.sportIds.includes(id)
        ? form.sportIds.filter((item) => item !== id)
        : [...form.sportIds, id],
    )
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onNoticeChange(null)
    setFormError(null)
    const preco = parsePrice(form.precoHora)
    if (preco === null) {
      setFormError('Informe um preço por hora válido (ex.: 100,00).')
      return
    }
    setBusy(true)
    const funcionamentoOriginal = funcionamentoOriginalRef.current
    const funcionamentoOriginalTexto = Object.values(funcionamentoOriginal ?? {}).join(' · ')
    const funcionamento =
      funcionamentoOriginal && form.funcionamento === funcionamentoOriginalTexto
        ? funcionamentoOriginal
        : { horario: form.funcionamento }
    const fotos = form.fotos
      .map((photo) => ({ ...photo, url: photo.url.trim() }))
      .filter((photo) => photo.url)
    const payload = {
      proprietarioId: editing?.proprietarioId ?? ownerId,
      nome: form.nome.trim(),
      endereco: form.endereco.trim(),
      bairro: form.bairro.trim(),
      cidade: form.cidade.trim(),
      precoHora: preco,
      regrasUso: form.regrasUso.trim(),
      esporteIds: form.sportIds,
      funcionamento,
      politicaCancelamento: {
        prazoHoras: Number(form.cancelamentoHoras),
        reembolsoPercentual: Number(form.cancelamentoPercentual),
      },
      modoConfirmacao: form.modoConfirmacao,
      fotos,
    }
    try {
      await request(editing ? `/api/quadras/${editing.id}` : '/api/quadras', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      })
      setDialog(false)
      onNoticeChange({
        text: editing ? 'Quadra atualizada.' : 'Quadra cadastrada.',
        kind: 'success',
      })
      await onRefresh(true)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Não foi possível salvar')
    } finally {
      setBusy(false)
    }
  }

  async function executarInativar(court: Court) {
    try {
      await request(`/api/quadras/${court.id}/inativar`, {
        method: 'PATCH',
        body: JSON.stringify({ proprietarioId: court.proprietarioId }),
      })
      setConfirmAction(null)
      onNoticeChange({ text: 'Quadra inativada e retirada do catálogo.', kind: 'success' })
      await onRefresh(true)
    } catch (error) {
      setConfirmAction(null)
      onNoticeChange({
        text: error instanceof Error ? error.message : 'Não foi possível inativar',
        kind: 'error',
      })
    }
  }

  async function executarExcluir(court: Court) {
    try {
      await request(`/api/quadras/${court.id}?proprietarioId=${court.proprietarioId}`, {
        method: 'DELETE',
      })
      setConfirmAction(null)
      onNoticeChange({ text: 'Quadra excluída.', kind: 'success' })
      await onRefresh(true)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível excluir'
      if (message.includes('reservas futuras')) {
        setConfirmAction({
          title: 'Exclusão bloqueada',
          message: `${message}. Inativar retira a quadra do catálogo mantendo as reservas existentes, e você pode reativá-la depois.`,
          confirmLabel: 'Inativar em vez disso',
          tone: 'neutral',
          onConfirm: () => executarInativar(court),
        })
      } else {
        setConfirmAction(null)
        onNoticeChange({ text: message, kind: 'error' })
      }
    }
  }

  function deactivate(court: Court) {
    if (court.status === 'INATIVA') return
    setConfirmAction({
      title: `Inativar “${court.nome}”?`,
      message:
        'A quadra sai do catálogo e deixa de aceitar novas reservas. Você pode reativá-la quando quiser.',
      confirmLabel: 'Inativar quadra',
      tone: 'neutral',
      onConfirm: () => executarInativar(court),
    })
  }

  function remove(court: Court) {
    setConfirmAction({
      title: `Excluir “${court.nome}”?`,
      message:
        'A exclusão é permanente e não pode ser desfeita. O histórico de reservas vinculado também será afetado.',
      confirmLabel: 'Excluir quadra',
      tone: 'danger',
      onConfirm: () => executarExcluir(court),
    })
  }

  async function reactivate(court: Court) {
    try {
      await request(`/api/quadras/${court.id}/reativar`, {
        method: 'PATCH',
        body: JSON.stringify({ proprietarioId: court.proprietarioId }),
      })
      onNoticeChange({ text: 'Quadra reativada e de volta ao catálogo.', kind: 'success' })
      await onRefresh(true)
    } catch (error) {
      onNoticeChange({
        text: error instanceof Error ? error.message : 'Não foi possível reativar',
        kind: 'error',
      })
    }
  }

  async function runConfirm(action: () => Promise<void>) {
    setBusy(true)
    try {
      await action()
    } finally {
      setBusy(false)
    }
  }

  function addPhoto() {
    update('fotos', [...form.fotos, { formato: 'JPG', tamanhoBytes: 0, url: '' }])
  }

  function editPhoto(index: number, field: keyof Photo, value: string | number) {
    update(
      'fotos',
      form.fotos.map((photo, i) => (i === index ? { ...photo, [field]: value } : photo)),
    )
  }

  function removePhoto(index: number) {
    update(
      'fotos',
      form.fotos.filter((_, i) => i !== index),
    )
  }

  const courtHandlers: CourtActionHandlers = {
    onEdit: startEdit,
    onDeactivate: deactivate,
    onReactivate: (court) => void reactivate(court),
    onRemove: remove,
  }

  return (
    <div className="mx-auto max-w-container px-16 pb-16 pt-10 max-1050:px-6 max-1050:py-8 max-760:px-5 max-760:pb-12 max-760:pt-6">
      <div className="mb-8 flex items-end justify-between gap-6 max-760:items-start max-760:gap-4 max-500:block">
        <div>
          <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
            Administração
          </div>
          <h1 className="m-0 font-display text-headline-lg text-on-surface max-760:text-headline-lg-mobile">
            Minhas quadras
          </h1>
          <p className="mt-2 text-body-md text-on-surface-variant max-760:max-w-[320px]">
            Cadastre e gerencie os espaços disponíveis para reserva.
          </p>
        </div>
        <Button onClick={startCreate} className="max-760:whitespace-nowrap max-760:px-4 max-500:mt-4">
          <PlusIcon className="h-5 w-5" /> Nova quadra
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
            <CheckIcon className="h-4 w-4 flex-none" />
          ) : (
            <AlertIcon className="h-4 w-4 flex-none" />
          )}
          {notice.text}
          <button
            className="ml-auto grid h-11 w-11 place-items-center rounded-full text-inherit opacity-70 transition hover:opacity-100"
            onClick={() => onNoticeChange(null)}
            aria-label="Fechar aviso"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
      )}

      <CourtsSummary
        total={courts.length}
        active={activeCount}
        pending={pendingCount}
        loaded={summaryLoaded}
      />

      <section className="overflow-hidden rounded-xl border border-surface-high bg-surface-lowest shadow-ambient">
        <div className="flex items-center justify-between gap-4 px-6 pb-4 pt-6 max-760:p-5 max-500:items-start max-500:gap-3">
          <div>
            <h2 className="m-0 font-display text-[20px] font-semibold leading-[28px] text-on-surface">
              Quadras cadastradas
            </h2>
            <p className="mt-1 text-[14px] leading-[20px] text-on-surface-variant max-500:max-w-[240px]">
              Consulte os detalhes e atualize suas informações.
            </p>
          </div>
          <Button
            variant="subtle"
            size="sm"
            disabled={loading}
            aria-busy={loading}
            onClick={() => void onRefresh()}
            title="Atualizar lista"
            aria-label="Atualizar lista"
          >
            <RefreshIcon /> <span className="max-500:hidden">Atualizar</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-y border-surface-high bg-surface-low px-6 py-4 max-760:px-5">
          <label className="flex h-11 w-[min(360px,60%)] items-center gap-2 rounded-lg border border-outline-variant bg-surface-lowest px-3 text-on-surface-variant transition focus-within:border-primary focus-within:shadow-focus-primary max-500:w-full">
            <SearchIcon className="h-[18px] w-[18px] flex-none" />
            <input
              type="search"
              className="w-full border-0 bg-transparent text-[14px] text-on-surface outline-none placeholder:text-on-surface-variant max-500:text-[13px]"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por nome, bairro ou endereço"
              aria-label="Buscar quadras"
            />
          </label>
          <label className="flex items-center gap-2 text-[13px] font-medium text-on-surface-variant">
            <span>Status:</span>
            <Select
              controlSize="sm"
              aria-label="Filtrar por status"
              className="w-auto min-w-[170px]"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="TODOS">Todos</option>
              <option value="ATIVA">Ativa</option>
              <option value="PENDENTE_APROVACAO">Aguardando aprovação</option>
              <option value="INATIVA">Inativa</option>
            </Select>
          </label>
        </div>

        {staleError && (
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-b border-error/20 bg-error-container px-6 py-3 text-[13px] text-on-error-container max-760:px-4"
            role="alert"
          >
            <span>Não foi possível atualizar a lista: {staleError}</span>
            <Button size="sm" variant="danger" onClick={() => void onRefresh()}>
              Tentar novamente
            </Button>
          </div>
        )}

        <CourtsList courts={visible} loading={loading} empty={courtsEmpty} {...courtHandlers} />

        <footer className="flex min-h-[52px] items-center gap-1 border-t border-surface-high px-6 text-[12px] font-medium text-on-surface-variant max-760:px-5">
          Exibindo <strong className="text-on-surface">{visible.length}</strong> de{' '}
          <strong className="text-on-surface">{summaryLoaded ? courts.length : '…'}</strong>{' '}
          quadras
          <span className="ml-auto max-760:hidden">Preços por hora em reais (R$)</span>
        </footer>
      </section>

      {!sports.length && !loading && (
        <p className="mx-1 my-4 text-[12px] text-on-surface-variant">
          O catálogo de esportes está vazio no momento.
        </p>
      )}

      {confirmAction && (
        <ConfirmDialog
          action={confirmAction}
          busy={busy}
          onCancel={() => setConfirmAction(null)}
          onConfirm={() => void runConfirm(confirmAction.onConfirm)}
        />
      )}
      {dialog && (
        <CourtFormDialog
          editing={editing}
          form={form}
          sports={sports}
          busy={busy}
          error={formError}
          onUpdate={update}
          onToggleSport={toggleSport}
          onAddPhoto={addPhoto}
          onEditPhoto={editPhoto}
          onRemovePhoto={removePhoto}
          onSubmit={(event) => void save(event)}
          onClose={requestCloseDialog}
        />
      )}
    </div>
  )
}
