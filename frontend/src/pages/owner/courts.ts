import type { Court, CourtForm } from '../../types/models'

export const emptyForm: CourtForm = {
  nome: '',
  endereco: '',
  bairro: '',
  cidade: '',
  precoHora: '',
  regrasUso: '',
  sportIds: [],
  modoConfirmacao: 'AUTOMATICA',
  funcionamento: 'Segunda a domingo, 08:00 às 22:00',
  cancelamentoHoras: '24',
  cancelamentoPercentual: '100',
  fotos: [],
}

export const statusMeta: Record<string, { label: string; className: string }> = {
  PENDENTE_APROVACAO: {
    label: 'Aguardando aprovação',
    className: 'bg-secondary-container text-on-secondary-container',
  },
  ATIVA: { label: 'Ativa', className: 'bg-primary/10 text-primary' },
  INATIVA: {
    label: 'Inativa',
    className: 'bg-surface-container-high text-on-surface-variant',
  },
}

export function parsePrice(value: string): number | null {
  const parsed = Number(value.replace(',', '.'))
  return value.trim() && Number.isFinite(parsed) && parsed >= 0 ? parsed : null
}

export function toCourtForm(court: Court): CourtForm {
  return {
    nome: court.nome,
    endereco: court.endereco,
    bairro: court.bairro,
    cidade: court.cidade,
    precoHora: String(court.precoHora).replace('.', ','),
    regrasUso: court.regrasUso,
    sportIds: court.esportes.map((item) => item.esporte.id),
    modoConfirmacao: court.modoConfirmacao,
    funcionamento:
      Object.values(court.funcionamento ?? {}).join(' · ') || 'Segunda a domingo, 08:00 às 22:00',
    cancelamentoHoras: String(court.politicaCancelamento?.prazoHoras ?? 24),
    cancelamentoPercentual: String(court.politicaCancelamento?.reembolsoPercentual ?? 100),
    fotos: court.fotos ?? [],
  }
}

export function matchesQuery(court: Court, query: string): boolean {
  const haystack = `${court.nome} ${court.endereco} ${court.bairro} ${court.cidade}`
  return haystack.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'))
}
