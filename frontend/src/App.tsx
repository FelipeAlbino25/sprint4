import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import './App.css'
import { clearSession, getInitials, loadSession, perfilLabel, saveSession, type UserSession } from './auth'
import { LoginPage } from './LoginPage'
import { ProfilePortal } from './ProfilePortal'
import { ReservasPage, type Reservation } from './ReservasPage'
import { PractitionerCatalog } from './pages/PractitionerCatalog'

type Sport = { id: number; nome: string }
type Photo = { id?: number; formato: string; tamanhoBytes: number; url: string }
type Court = {
  id: number; proprietarioId: number; nome: string; endereco: string; bairro: string; cidade: string; latitude?: number | null; longitude?: number | null
  precoHora: string | number; regrasUso: string; funcionamento: Record<string, string>; politicaCancelamento: Record<string, number>
  modoConfirmacao: string; status: string; esportes: { esporte: Sport }[]; fotos: Photo[]
}
type CourtForm = { nome: string; endereco: string; bairro: string; cidade: string; precoHora: string; regrasUso: string; sportIds: number[]; modoConfirmacao: string; funcionamento: string; cancelamentoHoras: string; cancelamentoPercentual: string; fotos: Photo[] }
const emptyForm: CourtForm = { nome: '', endereco: '', bairro: '', cidade: '', precoHora: '', regrasUso: '', sportIds: [], modoConfirmacao: 'AUTOMATICA', funcionamento: 'Segunda a domingo, 08:00 às 22:00', cancelamentoHoras: '24', cancelamentoPercentual: '100', fotos: [] }
const statusName: Record<string, string> = { PENDENTE_APROVACAO: 'Pendente', ATIVA: 'Ativa', INATIVA: 'Inativa' }

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.error || `Falha na solicitação (${response.status})`)
  }
  return response.status === 204 ? undefined as T : response.json()
}

function App() {
  const [user, setUser] = useState<UserSession | null>(() => loadSession())
  const [section, setSection] = useState<'quadras' | 'reservas'>('quadras')
  const [courts, setCourts] = useState<Court[]>([])
  const [sports, setSports] = useState<Sport[]>([])
  const [pendingReservationsCount, setPendingReservationsCount] = useState(0)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('TODOS')
  const [form, setForm] = useState<CourtForm>(emptyForm)
  const [editing, setEditing] = useState<Court | null>(null)
  const [dialog, setDialog] = useState(false)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState<{ text: string; kind: 'success' | 'error' } | null>(null)

  const refresh = useCallback(async () => {
    if (!user || user.perfil !== 'PROPRIETARIO') return
    setLoading(true)
    try {
      const [items, catalog, pendingReservas] = await Promise.all([
        request<Court[]>(`/api/quadras?proprietarioId=${user.id}`),
        request<Sport[]>('/api/quadras/esportes'),
        request<Reservation[]>(`/api/reservas?proprietarioId=${user.id}&status=AGUARDANDO_CONFIRMACAO`),
      ])
      setCourts(items); setSports(catalog); setPendingReservationsCount(pendingReservas.length)
    } catch (error) { setNotice({ text: error instanceof Error ? error.message : 'Não foi possível carregar os dados', kind: 'error' }) }
    finally { setLoading(false) }
  }, [user])
  useEffect(() => { void refresh() }, [refresh])

  function handleLogin(session: UserSession) {
    saveSession(session)
    setUser(session)
    setNotice(null)
  }

  function handleLogout() {
    clearSession()
    setUser(null)
    setSection('quadras')
    setCourts([])
    setSports([])
    setPendingReservationsCount(0)
    setNotice(null)
  }

  const visible = useMemo(() => courts.filter((court) => {
    const matchesText = `${court.nome} ${court.endereco}`.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'))
    return matchesText && (statusFilter === 'TODOS' || court.status === statusFilter)
  }), [courts, query, statusFilter])
  const activeCount = courts.filter((court) => court.status === 'ATIVA').length
  const pendingCount = courts.filter((court) => court.status === 'PENDENTE_APROVACAO').length

  function startCreate() { setEditing(null); setForm(emptyForm); setDialog(true) }
  function startEdit(court: Court) {
    setEditing(court)
    setForm({ nome: court.nome, endereco: court.endereco, bairro: court.bairro, cidade: court.cidade, precoHora: String(court.precoHora), regrasUso: court.regrasUso,
      sportIds: court.esportes.map((item) => item.esporte.id), modoConfirmacao: court.modoConfirmacao,
      funcionamento: Object.values(court.funcionamento ?? {}).join(' · ') || 'Segunda a domingo, 08:00 às 22:00',
      cancelamentoHoras: String(court.politicaCancelamento?.prazoHoras ?? 24), cancelamentoPercentual: String(court.politicaCancelamento?.reembolsoPercentual ?? 100), fotos: court.fotos ?? [] })
    setDialog(true)
  }
  function update<K extends keyof CourtForm>(key: K, value: CourtForm[K]) { setForm((current) => ({ ...current, [key]: value })) }
  function toggleSport(id: number) { update('sportIds', form.sportIds.includes(id) ? form.sportIds.filter((item) => item !== id) : [...form.sportIds, id]) }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice(null)
    const payload = { proprietarioId: editing?.proprietarioId ?? user?.id ?? 1, nome: form.nome.trim(), endereco: form.endereco.trim(), bairro: form.bairro.trim(), cidade: form.cidade.trim(), precoHora: Number(form.precoHora), regrasUso: form.regrasUso.trim(), esporteIds: form.sportIds,
      funcionamento: { horario: form.funcionamento }, politicaCancelamento: { prazoHoras: Number(form.cancelamentoHoras), reembolsoPercentual: Number(form.cancelamentoPercentual) }, modoConfirmacao: form.modoConfirmacao,
      ...(editing ? { fotos: form.fotos } : {}) }
    try {
      await request(editing ? `/api/quadras/${editing.id}` : '/api/quadras', { method: editing ? 'PUT' : 'POST', body: JSON.stringify(payload) })
      setDialog(false); setNotice({ text: editing ? 'Quadra atualizada.' : 'Quadra cadastrada.', kind: 'success' }); await refresh()
    } catch (error) { setNotice({ text: error instanceof Error ? error.message : 'Não foi possível salvar', kind: 'error' }) }
    finally { setBusy(false) }
  }
  async function deactivate(court: Court) {
    if (court.status === 'INATIVA' || !window.confirm(`Inativar “${court.nome}”? Ela será retirada do catálogo.`)) return
    try {
      await request(`/api/quadras/${court.id}/inativar`, { method: 'PATCH', body: JSON.stringify({ proprietarioId: court.proprietarioId }) })
      setNotice({ text: 'Quadra inativada e retirada do catálogo.', kind: 'success' }); await refresh()
    } catch (error) { setNotice({ text: error instanceof Error ? error.message : 'Não foi possível inativar', kind: 'error' }) }
  }
  async function remove(court: Court) {
    if (!window.confirm(`Excluir “${court.nome}”?`)) return
    try { await request(`/api/quadras/${court.id}?proprietarioId=${court.proprietarioId}`, { method: 'DELETE' }); setNotice({ text: 'Quadra excluída.', kind: 'success' }); await refresh() }
    catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível excluir'
      if (message.includes('reservas futuras') && window.confirm(`${message}. Deseja inativar a quadra?`)) { await deactivate(court); return }
      setNotice({ text: message, kind: 'error' })
    }
  }
  function addPhoto() { update('fotos', [...form.fotos, { formato: 'JPG', tamanhoBytes: 0, url: '' }]) }
  function editPhoto(index: number, field: keyof Photo, value: string | number) { update('fotos', form.fotos.map((photo, i) => i === index ? { ...photo, [field]: value } : photo)) }

  if (!user) {
    return <LoginPage onLogin={handleLogin} />
  }

  if (user.perfil === 'PRATICANTE') {
    return <PractitionerCatalog key={user.id} user={user} onLogout={handleLogout} />
  }

  if (user.perfil !== 'PROPRIETARIO') {
    return <ProfilePortal user={user} onLogout={handleLogout} />
  }

  const initials = getInitials(user.nome)

  return <div className="admin-shell">
    <aside className="sidebar">
      <a className="brand" href="#inicio"><span className="brand-mark">q.</span><span>quadra<span className="brand-light">base</span><small>PAINEL DO PROPRIETÁRIO</small></span></a>
      <div className="nav-label">GESTÃO</div>
      <a className={`nav-item ${section === 'quadras' ? 'active' : ''}`} href="#quadras" onClick={(e) => { e.preventDefault(); setSection('quadras') }}><span className="nav-icon">▦</span>Minhas quadras<span className="nav-count">{courts.length}</span></a>
      <a className={`nav-item ${section === 'reservas' ? 'active' : ''}`} href="#reservas" onClick={(e) => { e.preventDefault(); setSection('reservas') }}><span className="nav-icon">◫</span>Gestão de reservas<span className={`nav-count ${pendingReservationsCount > 0 ? 'nav-count-amber' : ''}`}>{pendingReservationsCount}</span></a>
      <div className="sidebar-bottom"><div className="avatar">{initials}</div><div className="profile"><strong>{user.nome}</strong><span>{perfilLabel[user.perfil]}</span></div><button type="button" className="logout-button" onClick={handleLogout} title="Encerrar sessão">Sair</button></div>
    </aside>
    <main className="main-area" id={section}>
      <header className="topbar"><div className="breadcrumbs">Painel <span>/</span> <strong>{section === 'quadras' ? 'Minhas quadras' : 'Gestão de reservas'}</strong></div><div className="topbar-right"><span className="connection"><i /> API conectada</span><button type="button" className="button subtle" onClick={handleLogout}>Sair</button><div className="avatar small">{initials}</div></div></header>
      {section === 'reservas' ? (
        <ReservasPage user={user} courts={courts} onPendingCountChange={setPendingReservationsCount} />
      ) : (
      <div className="page-content">
        <div className="page-heading"><div><div className="eyebrow">ADMINISTRAÇÃO</div><h1>Minhas quadras</h1><p>Cadastre e gerencie os espaços disponíveis para reserva.</p></div><button className="button primary" onClick={startCreate}><span>＋</span> Nova quadra</button></div>
        {notice && <div className={`notice ${notice.kind}`} role="status"><span>{notice.kind === 'success' ? '✓' : '!'}</span>{notice.text}<button onClick={() => setNotice(null)} aria-label="Fechar aviso">×</button></div>}
        <section className="stats-grid" aria-label="Resumo das quadras">
          <article className="stat-card"><div className="stat-icon slate">▦</div><div><span>Total de quadras</span><strong>{courts.length}</strong></div><small>no seu cadastro</small></article>
          <article className="stat-card"><div className="stat-icon green">✓</div><div><span>Ativas</span><strong>{activeCount}</strong></div><small>visíveis no catálogo</small></article>
          <article className="stat-card"><div className="stat-icon amber">◷</div><div><span>Aguardando aprovação</span><strong>{pendingCount}</strong></div><small>em análise</small></article>
        </section>
        <section className="table-card">
          <div className="table-heading"><div><h2>Quadras cadastradas</h2><p>Consulte os detalhes e atualize suas informações.</p></div><button className="button subtle" onClick={() => void refresh()} title="Atualizar lista">↻ <span>Atualizar</span></button></div>
          <div className="filters"><label className="search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por nome ou endereço" /></label><label className="filter-select"><span>Status:</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="TODOS">Todos</option><option value="ATIVA">Ativa</option><option value="PENDENTE_APROVACAO">Pendente</option><option value="INATIVA">Inativa</option></select></label></div>
          <div className="table-scroll"><table><thead><tr><th>QUADRA</th><th>ESPORTES</th><th>PREÇO / HORA</th><th>STATUS</th><th className="actions-head">AÇÕES</th></tr></thead><tbody>
            {loading ? <tr><td colSpan={5} className="empty-state">Carregando quadras…</td></tr> : visible.length === 0 ? <tr><td colSpan={5} className="empty-state"><span className="empty-icon">▦</span><strong>{courts.length ? 'Nenhum resultado encontrado' : 'Você ainda não cadastrou quadras'}</strong><span>{courts.length ? 'Tente mudar a busca ou o filtro.' : 'Comece adicionando seu primeiro espaço esportivo.'}</span>{!courts.length && <button className="button primary compact" onClick={startCreate}>＋ Nova quadra</button>}</td></tr> : visible.map((court) => <tr key={court.id}><td><div className="court-cell"><div className="court-thumb">⌂</div><div><strong>{court.nome}</strong><span>{court.endereco}</span></div></div></td><td><div className="chips">{court.esportes.length ? court.esportes.map(({ esporte }) => <span className="chip" key={esporte.id}>{esporte.nome}</span>) : <span className="muted">—</span>}</div></td><td><strong className="price">R$ {Number(court.precoHora).toFixed(2).replace('.', ',')}</strong></td><td><span className={`badge ${court.status.toLowerCase()}`}><i />{statusName[court.status] ?? court.status}</span></td><td><div className="row-actions"><button onClick={() => startEdit(court)} aria-label={`Editar ${court.nome}`} title="Editar">✎</button>{court.status !== 'INATIVA' && <button onClick={() => void deactivate(court)} aria-label={`Inativar ${court.nome}`} title="Inativar e retirar do catálogo">⊖</button>}<button className="delete-action" onClick={() => void remove(court)} aria-label={`Excluir ${court.nome}`} title="Excluir">⌫</button></div></td></tr>)}
          </tbody></table></div><footer className="table-footer">Exibindo <strong>{visible.length}</strong> de <strong>{courts.length}</strong> quadras<span>Dados atualizados ao consultar a API</span></footer>
        </section>
        {!sports.length && !loading && <p className="helper-note">O catálogo de esportes está vazio. Cadastre esportes no banco para vinculá-los às quadras.</p>}
      </div>
      )}
    </main>
    {dialog && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(false) }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="form-title"><header className="modal-header"><div><div className="eyebrow">CADASTRO DE ESPAÇO</div><h2 id="form-title">{editing ? 'Editar quadra' : 'Nova quadra'}</h2></div><button className="close-button" onClick={() => setDialog(false)} aria-label="Fechar">×</button></header>
      <form onSubmit={(event) => void save(event)}><div className="modal-body">
        <div className="form-section"><h3>Informações básicas</h3><div className="field-grid"><label className="field full"><span>Nome da quadra <b>*</b></span><input required maxLength={100} value={form.nome} onChange={(e) => update('nome', e.target.value)} placeholder="Ex.: Arena Central — Quadra 1" /></label><label className="field full"><span>Endereço <b>*</b></span><input required value={form.endereco} onChange={(e) => update('endereco', e.target.value)} placeholder="Rua e número" /><small>As coordenadas serão obtidas pela geolocalização mockada.</small></label><label className="field"><span>Bairro <b>*</b></span><input required value={form.bairro} onChange={(e) => update('bairro', e.target.value)} placeholder="Ex.: Centro" /></label><label className="field"><span>Cidade <b>*</b></span><input required value={form.cidade} onChange={(e) => update('cidade', e.target.value)} placeholder="Ex.: São Paulo" /></label><label className="field"><span>Preço por hora (R$) <b>*</b></span><input required type="number" min="0" step="0.01" value={form.precoHora} onChange={(e) => update('precoHora', e.target.value)} placeholder="100,00" /></label><label className="field"><span>Modo de confirmação</span><select value={form.modoConfirmacao} onChange={(e) => update('modoConfirmacao', e.target.value)}><option value="AUTOMATICA">Automática</option><option value="MANUAL">Manual</option></select></label><label className="field full"><span>Regras de uso <b>*</b></span><textarea required rows={3} value={form.regrasUso} onChange={(e) => update('regrasUso', e.target.value)} placeholder="Descreva as regras para utilização da quadra" /></label></div></div>
        <div className="form-section"><h3>Esportes disponíveis</h3>{sports.length ? <div className="sport-options">{sports.map((sport) => <label key={sport.id} className={`sport-option ${form.sportIds.includes(sport.id) ? 'selected' : ''}`}><input type="checkbox" checked={form.sportIds.includes(sport.id)} onChange={() => toggleSport(sport.id)} />{sport.nome}</label>)}</div> : <div className="inline-info">Nenhum esporte cadastrado no catálogo ainda.</div>}</div>
        <div className="form-section"><h3>Funcionamento e cancelamento</h3><div className="field-grid"><label className="field full"><span>Horário de funcionamento</span><input value={form.funcionamento} onChange={(e) => update('funcionamento', e.target.value)} placeholder="Segunda a domingo, 08:00 às 22:00" /></label><label className="field"><span>Prazo de cancelamento (horas)</span><input type="number" min="0" value={form.cancelamentoHoras} onChange={(e) => update('cancelamentoHoras', e.target.value)} /></label><label className="field"><span>Reembolso (%)</span><input type="number" min="0" max="100" value={form.cancelamentoPercentual} onChange={(e) => update('cancelamentoPercentual', e.target.value)} /></label></div></div>
        {editing && <div className="form-section"><div className="section-title-row"><h3>Fotos</h3><button type="button" className="text-button" onClick={addPhoto}>＋ Adicionar foto por URL</button></div>{form.fotos.map((photo, index) => <div className="photo-fields" key={index}><input aria-label="URL da foto" placeholder="https://…" value={photo.url} onChange={(e) => editPhoto(index, 'url', e.target.value)} /><select aria-label="Formato" value={photo.formato} onChange={(e) => editPhoto(index, 'formato', e.target.value)}><option>JPG</option><option>PNG</option></select><input aria-label="Tamanho em bytes" type="number" min="0" max="5242880" placeholder="Bytes" value={photo.tamanhoBytes || ''} onChange={(e) => editPhoto(index, 'tamanhoBytes', Number(e.target.value))} /><button type="button" className="remove-photo" onClick={() => update('fotos', form.fotos.filter((_, i) => i !== index))} aria-label="Remover foto">×</button></div>)}<small className="photo-help">JPG ou PNG, até 5 MB por imagem. O backend recebe URLs de fotos.</small></div>}
      </div><footer className="modal-footer"><span><b>*</b> Campos obrigatórios</span><div><button type="button" className="button subtle" onClick={() => setDialog(false)}>Cancelar</button><button type="submit" className="button primary" disabled={busy}>{busy ? 'Salvando…' : editing ? 'Salvar alterações' : 'Cadastrar quadra'}</button></div></footer></form>
    </section></div>}
  </div>
}
export default App
