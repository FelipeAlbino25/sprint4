import { useCallback, useEffect, useState, type FormEvent } from 'react'
import type { UserSession } from './auth'

export type CourtOption = {
  id: number
  nome: string
}

type UsuarioResumo = {
  id: number
  nome: string
  nomeUsuario: string
  perfil?: string
}

type HistoricoItem = {
  id: number
  statusAnterior: string | null
  statusNovo: string
  observacao: string | null
  criadoEm: string
  usuarioResponsavel: UsuarioResumo | null
}

type TransacaoItem = {
  id: number
  gatewayTxId: string
  tipo: string
  valor: string | number
  status: string
  criadoEm: string
  usuarioResponsavel: UsuarioResumo | null
}

type NotificacaoItem = {
  id: number
  titulo: string
  mensagem: string
  lida: boolean
  criadoEm: string
}

export type Reservation = {
  id: number
  quadraId: number
  praticanteId: number | null
  inicio: string
  fim: string
  valorTotal: string | number
  status: string
  justificativa: string | null
  criadoEm: string
  quadra: {
    id: number
    nome: string
    endereco: string
    modoConfirmacao: string
    proprietarioId: number
  }
  praticante: UsuarioResumo | null
  historicos: HistoricoItem[]
  transacoes: TransacaoItem[]
  notificacoes: NotificacaoItem[]
}

type ActionResponse = {
  reserva: Reservation
  mensagem: string
  reembolso: {
    aprovado: boolean
    codigoReembolso: string
    valorReembolsado: number
    simulado: boolean
    mensagem: string
  } | null
  notificacao: {
    registrada: boolean
    titulo: string
    mensagem: string
    envioExternoSimulado: boolean
  } | null
}

type ReservasPageProps = {
  user: UserSession
  courts: CourtOption[]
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

const readOnlyStatuses = new Set(['CONCLUIDA', 'CANCELADA', 'RECUSADA'])

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.error || `Falha na solicitação (${response.status})`)
  }
  return response.status === 204 ? (undefined as T) : response.json()
}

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

export function ReservasPage({ user, courts, onPendingCountChange }: ReservasPageProps) {
  const [reservas, setReservas] = useState<Reservation[]>([])
  const [allCount, setAllCount] = useState({ total: 0, pendentes: 0, confirmadas: 0 })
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
      setAllCount({ total: todas.length, pendentes, confirmadas })
      onPendingCountChange?.(pendentes)
    } catch {
      // resumo atualizado na próxima consulta principal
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
        setAllCount({ total: items.length, pendentes, confirmadas })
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
      const result = await request<ActionResponse>(`/api/reservas/${reserva.id}/confirmar`, {
        method: 'PATCH',
        body: JSON.stringify({ proprietarioId: user.id }),
      })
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

      const result = await request<ActionResponse>(endpoint, {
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
    <div className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">OCUPAÇÃO E AGENDA</div>
          <h1>Gestão de reservas</h1>
          <p>
            Acompanhe as reservas das suas quadras, confirme pendências ou realize recusas e
            cancelamentos com registro de histórico.
          </p>
        </div>
        <button
          type="button"
          className="button subtle"
          onClick={() => void refresh()}
          disabled={loading || busy}
        >
          ↻ Atualizar lista
        </button>
      </div>

      {notice && (
        <div className={`notice ${notice.kind}`} role="status">
          <span>{notice.kind === 'success' ? '✓' : '!'}</span>
          <div>{notice.text}</div>
          <button type="button" onClick={() => setNotice(null)} aria-label="Fechar aviso">
            ×
          </button>
        </div>
      )}

      <section className="stats-grid" aria-label="Resumo das reservas">
        <article
          className="stat-card clickable-stat"
          onClick={() => setStatusFilter('TODOS')}
          title="Ver todas as reservas"
        >
          <div className="stat-icon slate">◫</div>
          <div>
            <span>Total de reservas</span>
            <strong>{allCount.total}</strong>
          </div>
          <small>em suas quadras</small>
        </article>
        <article
          className="stat-card clickable-stat"
          onClick={() => setStatusFilter('AGUARDANDO_CONFIRMACAO')}
          title="Filtrar reservas aguardando confirmação"
        >
          <div className="stat-icon amber">◷</div>
          <div>
            <span>Aguardando confirmação</span>
            <strong>{allCount.pendentes}</strong>
          </div>
          <small>ação necessária</small>
        </article>
        <article
          className="stat-card clickable-stat"
          onClick={() => setStatusFilter('CONFIRMADA')}
          title="Filtrar reservas confirmadas"
        >
          <div className="stat-icon green">✓</div>
          <div>
            <span>Confirmadas</span>
            <strong>{allCount.confirmadas}</strong>
          </div>
          <small>horários garantidos</small>
        </article>
      </section>

      <section className="table-card">
        <div className="table-heading">
          <div>
            <h2>Reservas registradas</h2>
            <p>
              Filtre por quadra, status ou período. Reservas concluídas, recusadas ou canceladas
              são exibidas apenas para leitura.
            </p>
          </div>
          {hasActiveFilters && (
            <button type="button" className="button subtle" onClick={clearFilters}>
              ✕ Limpar filtros
            </button>
          )}
        </div>

        <div className="filters reservas-filters">
          <label className="filter-select">
            <span>Quadra:</span>
            <select
              aria-label="Filtrar por quadra"
              value={quadraFilter}
              onChange={(event) => setQuadraFilter(event.target.value)}
            >
              <option value="TODAS">Todas as quadras</option>
              {courts.map((court) => (
                <option key={court.id} value={String(court.id)}>
                  {court.nome}
                </option>
              ))}
            </select>
          </label>

          <label className="filter-select">
            <span>Status:</span>
            <select
              aria-label="Filtrar por status"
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
            </select>
          </label>

          <label className="filter-select date-filter">
            <span>De:</span>
            <input
              type="date"
              aria-label="Data inicial do período"
              value={dataInicio}
              onChange={(event) => setDataInicio(event.target.value)}
            />
          </label>

          <label className="filter-select date-filter">
            <span>Até:</span>
            <input
              type="date"
              aria-label="Data final do período"
              value={dataFim}
              onChange={(event) => setDataFim(event.target.value)}
            />
          </label>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>QUADRA</th>
                <th>PRATICANTE</th>
                <th>DATA E HORÁRIO</th>
                <th>VALOR</th>
                <th>STATUS</th>
                <th className="actions-head">AÇÕES</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="empty-state">
                    Carregando reservas…
                  </td>
                </tr>
              ) : reservas.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty-state">
                    <span className="empty-icon">◫</span>
                    <strong>
                      {hasActiveFilters
                        ? 'Nenhuma reserva encontrada para os filtros informados'
                        : 'Nenhuma reserva registrada nas suas quadras'}
                    </strong>
                    <span>
                      {hasActiveFilters
                        ? 'Tente ajustar quadra, status ou período selecionado.'
                        : 'Quando praticantes reservarem horários, elas aparecerão aqui.'}
                    </span>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        className="button primary compact"
                        onClick={clearFilters}
                      >
                        Limpar filtros
                      </button>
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
                    <tr key={reserva.id}>
                      <td>
                        <div className="court-cell">
                          <div className="court-thumb">◫</div>
                          <div>
                            <strong>{reserva.quadra.nome}</strong>
                            <span>
                              Confirmação{' '}
                              {reserva.quadra.modoConfirmacao === 'MANUAL'
                                ? 'manual'
                                : 'automática'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="practitioner-cell">
                          <strong>{reserva.praticante?.nome ?? 'Praticante não informado'}</strong>
                          <span>
                            {reserva.praticante
                              ? `@${reserva.praticante.nomeUsuario}`
                              : '—'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="datetime-cell">
                          <strong>{formatDate(reserva.inicio)}</strong>
                          <span>{formatTimeRange(reserva.inicio, reserva.fim)}</span>
                        </div>
                      </td>
                      <td>
                        <strong className="price">{formatCurrency(reserva.valorTotal)}</strong>
                      </td>
                      <td>
                        <span className={`badge ${reserva.status.toLowerCase()}`}>
                          <i />
                          {statusLabels[reserva.status] ?? reserva.status}
                        </span>
                      </td>
                      <td>
                        <div className="row-actions">
                          {podeConfirmar && (
                            <button
                              type="button"
                              className="confirm-action"
                              disabled={busy}
                              onClick={() => void handleConfirm(reserva)}
                              aria-label={`Confirmar reserva #${reserva.id}`}
                              title="Confirmar reserva"
                            >
                              ✓
                            </button>
                          )}
                          {podeRecusar && (
                            <button
                              type="button"
                              className="delete-action"
                              disabled={busy}
                              onClick={() => openActionModal('recusar', reserva)}
                              aria-label={`Recusar reserva #${reserva.id}`}
                              title="Recusar reserva (com reembolso integral)"
                            >
                              ✕
                            </button>
                          )}
                          {podeCancelar && (
                            <button
                              type="button"
                              className="delete-action"
                              disabled={busy}
                              onClick={() => openActionModal('cancelar', reserva)}
                              aria-label={`Cancelar reserva #${reserva.id}`}
                              title="Cancelar reserva ativa"
                            >
                              ⊘
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedDetails(reserva)}
                            aria-label={`Ver detalhes da reserva #${reserva.id}`}
                            title="Ver detalhes, histórico e notificações"
                          >
                            ≡
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <footer className="table-footer">
          Exibindo <strong>{reservas.length}</strong> de <strong>{allCount.total}</strong> reservas
          <span>Gateway de pagamento e notificações operam em modo simulado</span>
        </footer>
      </section>

      {actionModal && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busy) setActionModal(null)
          }}
        >
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="action-modal-title"
          >
            <header className="modal-header">
              <div>
                <div className="eyebrow">
                  {actionModal.kind === 'recusar' ? 'RECUSA DE RESERVA' : 'CANCELAMENTO DE RESERVA'}
                </div>
                <h2 id="action-modal-title">
                  {actionModal.kind === 'recusar'
                    ? `Recusar reserva #${actionModal.reserva.id}`
                    : `Cancelar reserva #${actionModal.reserva.id}`}
                </h2>
              </div>
              <button
                type="button"
                className="close-button"
                disabled={busy}
                onClick={() => setActionModal(null)}
                aria-label="Fechar"
              >
                ×
              </button>
            </header>

            <form onSubmit={(event) => void handleSubmitAction(event)}>
              <div className="modal-body">
                <div className="form-section">
                  <h3>Resumo da reserva</h3>
                  <div className="detail-grid">
                    <div>
                      <span>Quadra</span>
                      <strong>{actionModal.reserva.quadra.nome}</strong>
                    </div>
                    <div>
                      <span>Praticante</span>
                      <strong>{actionModal.reserva.praticante?.nome ?? '—'}</strong>
                    </div>
                    <div>
                      <span>Data e horário</span>
                      <strong>
                        {formatDate(actionModal.reserva.inicio)} ·{' '}
                        {formatTimeRange(actionModal.reserva.inicio, actionModal.reserva.fim)}
                      </strong>
                    </div>
                    <div>
                      <span>Valor da reserva</span>
                      <strong>{formatCurrency(actionModal.reserva.valorTotal)}</strong>
                    </div>
                  </div>
                </div>

                <div className="form-section">
                  <div className="inline-warning">
                    {modalReservaPaga ? (
                      <>
                        <strong>Reembolso integral automático (simulado):</strong> ao confirmar esta
                        ação, o sistema registrará uma solicitação de reembolso integral de{' '}
                        <strong>{formatCurrency(actionModal.reserva.valorTotal)}</strong> ao
                        praticante, atualizará o histórico (RNG-7) e enviará uma notificação com a
                        justificativa informada.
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

                <div className="form-section">
                  {modalError && (
                    <div className="notice error modal-notice" role="alert">
                      <span>!</span>
                      <div>{modalError}</div>
                    </div>
                  )}
                  <label className="field full">
                    <span>
                      Justificativa <b>*</b>
                    </span>
                    <textarea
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
                          ? 'Explique o motivo da recusa para o praticante (ex.: indisponibilidade excepcional da quadra).'
                          : 'Explique o motivo do cancelamento (ex.: manutenção emergencial ou condições climáticas).'
                      }
                      disabled={busy}
                    />
                    <small>
                      Campo obrigatório conforme PR.03 RN-3. A justificativa ficará registrada no
                      histórico e será incluída na notificação ao praticante.
                    </small>
                  </label>
                </div>
              </div>

              <footer className="modal-footer">
                <span>
                  <b>*</b> Campo obrigatório
                </span>
                <div>
                  <button
                    type="button"
                    className="button subtle"
                    disabled={busy}
                    onClick={() => setActionModal(null)}
                  >
                    Voltar
                  </button>
                  <button type="submit" className="button danger" disabled={busy}>
                    {busy
                      ? 'Processando…'
                      : actionModal.kind === 'recusar'
                        ? 'Confirmar recusa e reembolsar'
                        : modalReservaPaga
                          ? 'Confirmar cancelamento e reembolsar'
                          : 'Confirmar cancelamento'}
                  </button>
                </div>
              </footer>
            </form>
          </section>
        </div>
      )}

      {selectedDetails && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedDetails(null)
          }}
        >
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="details-modal-title"
          >
            <header className="modal-header">
              <div>
                <div className="eyebrow">DETALHES DA RESERVA</div>
                <h2 id="details-modal-title">
                  Reserva #{selectedDetails.id} ·{' '}
                  <span className={`badge ${selectedDetails.status.toLowerCase()}`}>
                    <i />
                    {statusLabels[selectedDetails.status] ?? selectedDetails.status}
                  </span>
                </h2>
              </div>
              <button
                type="button"
                className="close-button"
                onClick={() => setSelectedDetails(null)}
                aria-label="Fechar"
              >
                ×
              </button>
            </header>

            <div className="modal-body">
              {readOnlyStatuses.has(selectedDetails.status) && (
                <div className="form-section">
                  <div className="inline-info">
                    Esta reserva está em status{' '}
                    <strong>{statusLabels[selectedDetails.status]}</strong> e permite apenas
                    consulta de leitura (RNG-4).
                  </div>
                </div>
              )}

              <div className="form-section">
                <h3>Informações principais</h3>
                <div className="detail-grid">
                  <div>
                    <span>Quadra</span>
                    <strong>{selectedDetails.quadra.nome}</strong>
                  </div>
                  <div>
                    <span>Praticante</span>
                    <strong>
                      {selectedDetails.praticante
                        ? `${selectedDetails.praticante.nome} (@${selectedDetails.praticante.nomeUsuario})`
                        : 'Não informado'}
                    </strong>
                  </div>
                  <div>
                    <span>Data e horário</span>
                    <strong>
                      {formatDate(selectedDetails.inicio)} ·{' '}
                      {formatTimeRange(selectedDetails.inicio, selectedDetails.fim)}
                    </strong>
                  </div>
                  <div>
                    <span>Valor total</span>
                    <strong>{formatCurrency(selectedDetails.valorTotal)}</strong>
                  </div>
                  {selectedDetails.justificativa && (
                    <div className="detail-full">
                      <span>Justificativa registrada</span>
                      <strong>{selectedDetails.justificativa}</strong>
                    </div>
                  )}
                </div>
              </div>

              <div className="form-section">
                <h3>Histórico de mudanças de status (RNG-7)</h3>
                {selectedDetails.historicos.length === 0 ? (
                  <div className="inline-info">Nenhum evento de histórico registrado.</div>
                ) : (
                  <ul className="timeline-list">
                    {selectedDetails.historicos.map((item) => (
                      <li key={item.id} className="timeline-item">
                        <div className="timeline-top">
                          <strong>
                            {item.statusAnterior
                              ? `${statusLabels[item.statusAnterior] ?? item.statusAnterior} → `
                              : ''}
                            {statusLabels[item.statusNovo] ?? item.statusNovo}
                          </strong>
                          <span>{formatDateTime(item.criadoEm)}</span>
                        </div>
                        {item.observacao && <p>{item.observacao}</p>}
                        <small>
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

              <div className="form-section">
                <h3>Transações financeiras (Gateway simulado)</h3>
                {selectedDetails.transacoes.length === 0 ? (
                  <div className="inline-info">
                    Nenhuma transação financeira registrada para esta reserva.
                  </div>
                ) : (
                  <ul className="timeline-list">
                    {selectedDetails.transacoes.map((tx) => (
                      <li key={tx.id} className="timeline-item">
                        <div className="timeline-top">
                          <strong>
                            {tx.tipo === 'REEMBOLSO' ? 'Reembolso integral' : 'Pagamento'} ·{' '}
                            {formatCurrency(tx.valor)}
                          </strong>
                          <span>{formatDateTime(tx.criadoEm)}</span>
                        </div>
                        <small>
                          Status: <strong>{tx.status}</strong> · Código gateway:{' '}
                          <code>{tx.gatewayTxId}</code>
                        </small>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="form-section">
                <h3>Notificações registradas ao praticante (U.02)</h3>
                {selectedDetails.notificacoes.length === 0 ? (
                  <div className="inline-info">
                    Nenhuma notificação disparada para esta reserva até o momento.
                  </div>
                ) : (
                  <ul className="timeline-list">
                    {selectedDetails.notificacoes.map((notif) => (
                      <li key={notif.id} className="timeline-item">
                        <div className="timeline-top">
                          <strong>{notif.titulo}</strong>
                          <span>{formatDateTime(notif.criadoEm)}</span>
                        </div>
                        <p>{notif.mensagem}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <footer className="modal-footer">
              <span>Criada em {formatDateTime(selectedDetails.criadoEm)}</span>
              <div>
                {selectedDetails.status === 'AGUARDANDO_CONFIRMACAO' && (
                  <>
                    <button
                      type="button"
                      className="button danger"
                      disabled={busy}
                      onClick={() => openActionModal('recusar', selectedDetails)}
                    >
                      Recusar
                    </button>
                    <button
                      type="button"
                      className="button primary"
                      disabled={busy}
                      onClick={() => void handleConfirm(selectedDetails)}
                    >
                      Confirmar reserva
                    </button>
                  </>
                )}
                {(selectedDetails.status === 'CONFIRMADA' ||
                  selectedDetails.status === 'AGUARDANDO_PAGAMENTO') && (
                  <button
                    type="button"
                    className="button danger"
                    disabled={busy}
                    onClick={() => openActionModal('cancelar', selectedDetails)}
                  >
                    Cancelar reserva
                  </button>
                )}
                <button
                  type="button"
                  className="button subtle"
                  onClick={() => setSelectedDetails(null)}
                >
                  Fechar
                </button>
              </div>
            </footer>
          </section>
        </div>
      )}
    </div>
  )
}
