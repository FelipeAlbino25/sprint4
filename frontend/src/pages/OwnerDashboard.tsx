import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import type { UserSession } from '../lib/auth'
import { request } from '../lib/api'
import type { Court, CourtForm, Photo, Reservation, Sport } from '../types/models'
import { Button } from '../components/Button'
import { Field } from '../components/Field'
import { IconButton } from '../components/IconButton'
import { Input } from '../components/Input'
import { Select } from '../components/Select'
import { Textarea } from '../components/Textarea'
import { CalendarIcon, CourtIcon, MenuButton, Sidebar } from '../components/Sidebar'
import { useSidebar } from '../hooks/useSidebar'
import { OwnerReservations } from './OwnerReservations'

const emptyForm: CourtForm = { nome: '', endereco: '', bairro: '', cidade: '', precoHora: '', regrasUso: '', sportIds: [], modoConfirmacao: 'AUTOMATICA', funcionamento: 'Segunda a domingo, 08:00 às 22:00', cancelamentoHoras: '24', cancelamentoPercentual: '100', fotos: [] }
const statusName: Record<string, string> = { PENDENTE_APROVACAO: 'Pendente', ATIVA: 'Ativa', INATIVA: 'Inativa' }
const statusBadgeClass: Record<string, string> = {
  PENDENTE_APROVACAO: 'bg-secondary-container text-on-secondary-container',
  ATIVA: 'bg-primary/10 text-primary',
  INATIVA: 'bg-surface-container-high text-on-surface-variant',
}
const noticeKindClass = {
  success: 'border-primary/20 bg-primary/10 text-on-primary-container',
  error: 'border-error/20 bg-error-container text-on-error-container',
}
const sectionClass = 'border-b border-surface-high py-5 last:border-b-0'
const sectionTitleClass = 'mb-3 mt-0 font-display text-[16px] font-semibold leading-[24px] text-tertiary'
const tdClass = 'h-[72px] border-t border-surface-high px-4 text-[14px] text-on-surface-variant first:pl-6 last:pr-6 max-760:px-3'
const thClass = 'h-11 px-4 text-[11px] font-bold uppercase tracking-[0.08em] text-on-surface-variant first:pl-6 last:pr-6 max-760:px-3'

type OwnerDashboardProps = {
  user: UserSession
  onLogout: () => void
}

export function OwnerDashboard({ user, onLogout }: OwnerDashboardProps) {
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
  const nav = useSidebar()

  const refresh = useCallback(async () => {
    if (user.perfil !== 'PROPRIETARIO') return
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

  return <div className="flex min-h-screen bg-surface text-on-surface">
    <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-surface-lowest focus:px-4 focus:py-3 focus:text-[14px] focus:font-semibold focus:text-primary focus:shadow-modal">Pular para o conteúdo</a>
    <Sidebar
      user={user}
      subtitle="Painel do proprietário"
      items={[
        {
          label: 'Minhas quadras',
          href: '#quadras',
          icon: <CourtIcon />,
          current: section === 'quadras',
          badge: courts.length,
          badgeLabel: `${courts.length} quadras cadastradas`,
          onClick: () => setSection('quadras'),
        },
        {
          label: 'Gestão de reservas',
          href: '#reservas',
          icon: <CalendarIcon />,
          current: section === 'reservas',
          badge: pendingReservationsCount,
          badgeLabel: `${pendingReservationsCount} reservas aguardando confirmação`,
          onClick: () => setSection('reservas'),
        },
      ]}
      collapsed={nav.collapsed}
      onToggleCollapsed={nav.toggleCollapsed}
      mobileOpen={nav.mobileOpen}
      onCloseMobile={nav.closeMobile}
      onLogout={onLogout}
    />
    <main className={`min-h-screen bg-surface transition-[margin] duration-200 ${nav.collapsed ? 'ml-[84px] w-[calc(100%-84px)]' : 'ml-[260px] w-[calc(100%-260px)]'} max-900:ml-0 max-900:w-full`} id="conteudo">
      <header className="flex h-[72px] items-center gap-3 border-b border-surface-high bg-surface-lowest px-8 max-1050:px-6 max-760:h-16 max-760:px-4"><MenuButton onClick={nav.openMobile} /><div className="text-[13px] text-on-surface-variant max-500:text-[11px]">Painel <span className="px-2 text-outline-variant">/</span> <strong className="font-semibold text-tertiary">{section === 'quadras' ? 'Minhas quadras' : 'Gestão de reservas'}</strong></div><div className="ml-auto flex items-center gap-4"><span className="flex items-center gap-2 text-[12px] font-medium text-on-surface-variant max-500:hidden"><i className="h-2 w-2 rounded-full bg-primary shadow-status-primary" /> API conectada</span></div></header>
      {section === 'reservas' ? (
        <OwnerReservations user={user} courts={courts} onPendingCountChange={setPendingReservationsCount} />
      ) : (
      <div className="mx-auto max-w-container px-16 pb-16 pt-10 max-1050:px-6 max-1050:py-8 max-760:px-5 max-760:pb-12 max-760:pt-6">
        <div className="mb-8 flex items-end justify-between gap-6 max-760:items-start max-760:gap-4 max-500:block"><div><div className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">Administração</div><h1 className="m-0 font-display text-headline-lg text-on-surface max-760:text-headline-lg-mobile">Minhas quadras</h1><p className="mt-2 text-body-md text-on-surface-variant max-760:max-w-[320px]">Cadastre e gerencie os espaços disponíveis para reserva.</p></div><Button onClick={startCreate} className="max-760:whitespace-nowrap max-760:px-4 max-500:mt-4"><span className="text-[20px] font-normal">＋</span> Nova quadra</Button></div>
          {notice && <div className={`mb-6 flex items-center gap-3 rounded-lg border px-4 py-3 text-[14px] font-medium shadow-ambient ${noticeKindClass[notice.kind]}`} role="status"><span className="font-bold">{notice.kind === 'success' ? '✓' : '!'}</span>{notice.text}<button className="ml-auto rounded-full p-1 text-[18px] leading-none text-inherit opacity-70 transition hover:opacity-100" onClick={() => setNotice(null)} aria-label="Fechar aviso">×</button></div>}
        <section className="mb-6 grid grid-cols-3 gap-4 max-760:gap-3 max-500:grid-cols-1" aria-label="Resumo das quadras">
          <article className="grid grid-cols-[48px_1fr_auto] items-center gap-4 rounded-lg border border-surface-high bg-surface-lowest p-5 shadow-ambient max-1050:grid-cols-[44px_1fr] max-760:grid-cols-[40px_1fr] max-760:gap-3 max-760:p-4 max-500:grid-cols-[44px_1fr_auto]"><div className="grid h-12 w-12 place-items-center rounded-lg bg-primary/10 text-[20px] text-primary max-1050:h-11 max-1050:w-11 max-760:h-10 max-760:w-10 max-760:text-[18px] max-500:h-11 max-500:w-11"><CourtIcon className="h-5 w-5" /></div><div className="grid gap-1"><span className="text-[13px] font-medium text-on-surface-variant max-760:text-[12px]">Total de quadras</span><strong className="font-display text-headline-md text-on-surface max-760:text-[22px]">{courts.length}</strong></div><small className="self-end text-right text-[11px] font-medium text-outline max-1050:hidden max-500:block">no seu cadastro</small></article>
          <article className="grid grid-cols-[48px_1fr_auto] items-center gap-4 rounded-lg border border-surface-high bg-surface-lowest p-5 shadow-ambient max-1050:grid-cols-[44px_1fr] max-760:grid-cols-[40px_1fr] max-760:gap-3 max-760:p-4 max-500:grid-cols-[44px_1fr_auto]"><div className="grid h-12 w-12 place-items-center rounded-lg bg-primary-container/40 text-[20px] text-on-primary-container max-1050:h-11 max-1050:w-11 max-760:h-10 max-760:w-10 max-760:text-[18px] max-500:h-11 max-500:w-11">✓</div><div className="grid gap-1"><span className="text-[13px] font-medium text-on-surface-variant max-760:text-[12px]">Ativas</span><strong className="font-display text-headline-md text-on-surface max-760:text-[22px]">{activeCount}</strong></div><small className="self-end text-right text-[11px] font-medium text-outline max-1050:hidden max-500:block">visíveis no catálogo</small></article>
          <article className="grid grid-cols-[48px_1fr_auto] items-center gap-4 rounded-lg border border-surface-high bg-surface-lowest p-5 shadow-ambient max-1050:grid-cols-[44px_1fr] max-760:grid-cols-[40px_1fr] max-760:gap-3 max-760:p-4 max-500:grid-cols-[44px_1fr_auto]"><div className="grid h-12 w-12 place-items-center rounded-lg bg-secondary-container text-[20px] text-on-secondary-container max-1050:h-11 max-1050:w-11 max-760:h-10 max-760:w-10 max-760:text-[18px] max-500:h-11 max-500:w-11">◷</div><div className="grid gap-1"><span className="text-[13px] font-medium text-on-surface-variant max-760:text-[12px]">Aguardando aprovação</span><strong className="font-display text-headline-md text-on-surface max-760:text-[22px]">{pendingCount}</strong></div><small className="self-end text-right text-[11px] font-medium text-outline max-1050:hidden max-500:block">em análise</small></article>
        </section>
        <section className="overflow-hidden rounded-xl border border-surface-high bg-surface-lowest shadow-ambient">
          <div className="flex items-center justify-between gap-4 px-6 pb-4 pt-6 max-760:p-5 max-500:items-start max-500:gap-3"><div><h2 className="m-0 font-display text-[20px] font-semibold leading-[28px] text-on-surface">Quadras cadastradas</h2><p className="mt-1 text-[14px] leading-[20px] text-on-surface-variant max-500:max-w-[240px]">Consulte os detalhes e atualize suas informações.</p></div><Button variant="subtle" size="sm" onClick={() => void refresh()} title="Atualizar lista">↻ <span className="max-500:hidden">Atualizar</span></Button></div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-surface-high bg-surface-low px-6 py-4 max-760:px-5"><label className="flex h-11 w-[min(360px,60%)] items-center gap-2 rounded-lg border border-outline-variant bg-surface-lowest px-3 text-outline transition focus-within:border-primary focus-within:shadow-focus-primary max-500:w-full"><span className="rotate-[-20deg] text-[18px] leading-none">⌕</span><input className="w-full border-0 bg-transparent text-[14px] text-on-surface outline-none placeholder:text-outline max-500:text-[13px]" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por nome ou endereço" /></label><label className="flex items-center gap-2 text-[13px] font-medium text-on-surface-variant"><span className="max-760:hidden">Status:</span><select className="h-11 rounded-lg border border-outline-variant bg-surface-lowest py-2 pl-3 pr-8 text-[14px] text-on-surface outline-none transition focus:border-primary focus:shadow-focus-primary max-500:max-w-[130px]" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="TODOS">Todos</option><option value="ATIVA">Ativa</option><option value="PENDENTE_APROVACAO">Pendente</option><option value="INATIVA">Inativa</option></select></label></div>
          <div className="overflow-x-auto"><table className="w-full border-collapse text-left"><thead className="bg-surface-low"><tr><th className={thClass}>Quadra</th><th className={thClass}>Esportes</th><th className={thClass}>Preço / hora</th><th className={thClass}>Status</th><th className={`${thClass} text-right`}>Ações</th></tr></thead><tbody>
            {loading ? <tr><td colSpan={5} className="h-[200px] border-t border-surface-high px-6 py-6 text-center text-[14px] text-on-surface-variant">Carregando quadras…</td></tr> : visible.length === 0 ? <tr><td colSpan={5} className="h-[200px] border-t border-surface-high px-6 py-6 text-center"><span className="mx-auto mb-2 grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary"><CourtIcon className="h-6 w-6" /></span><strong className="block text-[15px] font-semibold text-on-surface">{courts.length ? 'Nenhum resultado encontrado' : 'Você ainda não cadastrou quadras'}</strong><span className="mt-1 block text-[13px] text-on-surface-variant">{courts.length ? 'Tente mudar a busca ou o filtro.' : 'Comece adicionando seu primeiro espaço esportivo.'}</span>{!courts.length && <Button size="sm" className="mx-auto mt-4" onClick={startCreate}>＋ Nova quadra</Button>}</td></tr> : visible.map((court) => <tr key={court.id} className="transition hover:bg-surface-low"><td className={tdClass}><div className="flex min-w-[240px] items-center gap-3 max-760:min-w-[200px]"><div className="grid h-11 w-11 flex-none place-items-center rounded-lg bg-primary/10 text-[20px] text-primary">⌂</div><div className="grid gap-0.5"><strong className="text-[14px] font-semibold text-on-surface">{court.nome}</strong><span className="max-w-[280px] truncate text-[13px] text-on-surface-variant max-760:max-w-[180px]">{court.endereco}</span></div></div></td><td className={tdClass}><div className="flex min-w-[100px] flex-wrap gap-1.5">{court.esportes.length ? court.esportes.map(({ esporte }) => <span className="rounded-full border border-primary/15 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-on-primary-container" key={esporte.id}>{esporte.nome}</span>) : <span className="text-outline">—</span>}</div></td><td className={tdClass}><strong className="whitespace-nowrap text-[14px] font-semibold text-on-surface">R$ {Number(court.precoHora).toFixed(2).replace('.', ',')}</strong></td><td className={tdClass}><span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${statusBadgeClass[court.status] ?? 'bg-surface-container-high text-on-surface-variant'}`}><i className="h-1.5 w-1.5 rounded-full bg-current" />{statusName[court.status] ?? court.status}</span></td><td className={tdClass}><div className="flex justify-end gap-1"><button className="grid h-9 w-9 place-items-center rounded-lg border border-transparent bg-transparent text-[16px] text-on-surface-variant transition hover:border-surface-high hover:bg-surface-container" onClick={() => startEdit(court)} aria-label={`Editar ${court.nome}`} title="Editar">✎</button>{court.status !== 'INATIVA' && <button className="grid h-9 w-9 place-items-center rounded-lg border border-transparent bg-transparent text-[16px] text-on-surface-variant transition hover:border-surface-high hover:bg-surface-container" onClick={() => void deactivate(court)} aria-label={`Inativar ${court.nome}`} title="Inativar e retirar do catálogo">⊖</button>}<button className="grid h-9 w-9 place-items-center rounded-lg border border-transparent bg-transparent text-[16px] text-on-surface-variant transition hover:border-surface-high hover:bg-surface-container hover:!border-error/20 hover:!bg-error-container hover:!text-on-error-container" onClick={() => void remove(court)} aria-label={`Excluir ${court.nome}`} title="Excluir">⌫</button></div></td></tr>)}
          </tbody></table></div><footer className="flex min-h-[52px] items-center gap-1 border-t border-surface-high px-6 text-[12px] font-medium text-on-surface-variant max-760:px-5">Exibindo <strong className="text-on-surface">{visible.length}</strong> de <strong className="text-on-surface">{courts.length}</strong> quadras<span className="ml-auto max-760:hidden">Dados atualizados ao consultar a API</span></footer>
        </section>
        {!sports.length && !loading && <p className="mx-1 my-4 text-[12px] text-on-surface-variant">O catálogo de esportes está vazio. Cadastre esportes no banco para vinculá-los às quadras.</p>}
      </div>
      )}
    </main>
    {dialog && <div className="fixed inset-0 z-[5] flex items-center justify-center bg-inverse-surface/50 p-6 backdrop-blur-[2px] max-500:p-3" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(false) }}><section className="flex max-h-[min(90vh,900px)] w-[min(680px,100%)] flex-col overflow-hidden rounded-xl bg-surface-lowest shadow-modal max-500:max-h-[94vh]" role="dialog" aria-modal="true" aria-labelledby="form-title"><header className="flex items-center justify-between border-b border-surface-high px-6 pb-4 pt-5 max-500:px-4"><div><div className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">Cadastro de espaço</div><h2 id="form-title" className="m-0 font-display text-headline-md text-on-surface">{editing ? 'Editar quadra' : 'Nova quadra'}</h2></div><IconButton label="Fechar" variant="plain" size="xs" onClick={() => setDialog(false)}>×</IconButton></header>
      <form className="flex min-h-0 flex-col" onSubmit={(event) => void save(event)}><div className="overflow-y-auto px-6 pb-3 pt-1 max-500:px-4">
        <div className={sectionClass}><h3 className={sectionTitleClass}>Informações básicas</h3><div className="grid grid-cols-2 gap-4 max-500:grid-cols-1"><Field label="Nome da quadra" required className="col-span-2 max-500:col-span-1"><Input required maxLength={100} value={form.nome} onChange={(e) => update('nome', e.target.value)} placeholder="Ex.: Arena Central — Quadra 1" /></Field><Field label="Endereço" required className="col-span-2 max-500:col-span-1" hint="As coordenadas serão obtidas pela geolocalização mockada."><Input required value={form.endereco} onChange={(e) => update('endereco', e.target.value)} placeholder="Rua e número" /></Field><Field label="Bairro" required><Input required value={form.bairro} onChange={(e) => update('bairro', e.target.value)} placeholder="Ex.: Centro" /></Field><Field label="Cidade" required><Input required value={form.cidade} onChange={(e) => update('cidade', e.target.value)} placeholder="Ex.: São Paulo" /></Field><Field label="Preço por hora (R$)" required><Input required type="number" min="0" step="0.01" value={form.precoHora} onChange={(e) => update('precoHora', e.target.value)} placeholder="100,00" /></Field><Field label="Modo de confirmação"><Select value={form.modoConfirmacao} onChange={(e) => update('modoConfirmacao', e.target.value)}><option value="AUTOMATICA">Automática</option><option value="MANUAL">Manual</option></Select></Field><Field label="Regras de uso" required className="col-span-2 max-500:col-span-1"><Textarea required rows={3} value={form.regrasUso} onChange={(e) => update('regrasUso', e.target.value)} placeholder="Descreva as regras para utilização da quadra" /></Field></div></div>
        <div className={sectionClass}><h3 className={sectionTitleClass}>Esportes disponíveis</h3>{sports.length ? <div className="flex flex-wrap gap-2">{sports.map((sport) => <label key={sport.id} className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] font-medium transition ${form.sportIds.includes(sport.id) ? 'border-primary bg-primary/10 text-on-primary-container' : 'border-outline-variant text-on-surface-variant hover:border-primary/40 hover:bg-primary/5'}`}><input className="accent-primary" type="checkbox" checked={form.sportIds.includes(sport.id)} onChange={() => toggleSport(sport.id)} />{sport.nome}</label>)}</div> : <div className="rounded-lg border border-surface-high bg-surface-low p-3 text-[13px] text-on-surface-variant">Nenhum esporte cadastrado no catálogo ainda.</div>}</div>
        <div className={sectionClass}><h3 className={sectionTitleClass}>Funcionamento e cancelamento</h3><div className="grid grid-cols-2 gap-4 max-500:grid-cols-1"><Field label="Horário de funcionamento" className="col-span-2 max-500:col-span-1"><Input value={form.funcionamento} onChange={(e) => update('funcionamento', e.target.value)} placeholder="Segunda a domingo, 08:00 às 22:00" /></Field><Field label="Prazo de cancelamento (horas)"><Input type="number" min="0" value={form.cancelamentoHoras} onChange={(e) => update('cancelamentoHoras', e.target.value)} /></Field><Field label="Reembolso (%)"><Input type="number" min="0" max="100" value={form.cancelamentoPercentual} onChange={(e) => update('cancelamentoPercentual', e.target.value)} /></Field></div></div>
        {editing && <div className={sectionClass}><div className="flex items-center justify-between"><h3 className={`${sectionTitleClass} mb-0`}>Fotos</h3><Button variant="text" size="sm" className="px-2 py-1" onClick={addPhoto}>＋ Adicionar foto por URL</Button></div>{form.fotos.map((photo, index) => <div className="mt-3 grid grid-cols-[1fr_90px_100px_36px] gap-2 max-500:grid-cols-[1fr_72px_80px_32px]" key={index}><Input controlSize="sm" aria-label="URL da foto" placeholder="https://…" value={photo.url} onChange={(e) => editPhoto(index, 'url', e.target.value)} /><Select controlSize="sm" aria-label="Formato" value={photo.formato} onChange={(e) => editPhoto(index, 'formato', e.target.value)}><option>JPG</option><option>PNG</option></Select><Input controlSize="sm" aria-label="Tamanho em bytes" type="number" min="0" max="5242880" placeholder="Bytes" value={photo.tamanhoBytes || ''} onChange={(e) => editPhoto(index, 'tamanhoBytes', Number(e.target.value))} /><IconButton label="Remover foto" variant="dangerPlain" size="xs" onClick={() => update('fotos', form.fotos.filter((_, i) => i !== index))}>×</IconButton></div>)}<small className="mt-2 block text-[12px] text-outline">JPG ou PNG, até 5 MB por imagem. O backend recebe URLs de fotos.</small></div>}
      </div><footer className="flex items-center justify-between gap-3 border-t border-surface-high bg-surface-low px-6 py-4 max-500:px-4"><span className="text-[12px] text-on-surface-variant"><b className="text-error">*</b> Campos obrigatórios</span><div className="flex gap-2"><Button variant="subtle" className="max-500:px-3 max-500:text-[13px]" onClick={() => setDialog(false)}>Cancelar</Button><Button type="submit" className="max-500:px-3 max-500:text-[13px]" disabled={busy}>{busy ? 'Salvando…' : editing ? 'Salvar alterações' : 'Cadastrar quadra'}</Button></div></footer></form>
    </section></div>}
  </div>
}
