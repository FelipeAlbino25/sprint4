export type Sport = { id: number; nome: string }

export type Photo = { id?: number; formato: string; tamanhoBytes: number; url: string }

export type Court = {
  id: number; proprietarioId: number; nome: string; endereco: string; bairro: string; cidade: string; latitude?: number | null; longitude?: number | null
  precoHora: string | number; regrasUso: string; funcionamento: Record<string, string>; politicaCancelamento: Record<string, number>
  modoConfirmacao: string; status: string; esportes: { esporte: Sport }[]; fotos: Photo[]
}

export type CourtForm = { nome: string; endereco: string; bairro: string; cidade: string; precoHora: string; regrasUso: string; sportIds: number[]; modoConfirmacao: string; funcionamento: string; cancelamentoHoras: string; cancelamentoPercentual: string; fotos: Photo[] }

export type CatalogOrder = '' | 'distancia' | 'preco' | 'avaliacao'

export type CatalogFilters = {
  q: string
  esporteId: string
  cidade: string
  precoMin: string
  precoMax: string
  data: string
  horaInicio: string
  horaFim: string
  ordenar: CatalogOrder
  raioKm: string
}

export type Coordinates = { latitude: number; longitude: number }

export type CatalogCourt = {
  id: number
  nome: string
  endereco: string
  bairro: string
  cidade: string
  precoHora: string
  distanciaKm: number | null
  esportes: Sport[]
  fotoPrincipal: Photo | null
  disponivel: boolean
  reservasFimDeSemana: number
}

export type CatalogResponse = {
  itens: CatalogCourt[]
  total: number
  ordenacaoAplicada: string
}

export type CourtSlot = {
  hora: string
  disponivel: boolean
  motivo: 'PASSADO' | 'OCUPADO' | 'BLOQUEIO_TEMPORARIO' | null
  preco: number
}

export type CourtDetail = {
  id: number
  nome: string
  endereco: string
  bairro: string
  cidade: string
  precoHora: string
  regrasUso: string
  funcionamento: Record<string, string>
  politicaCancelamento: Record<string, number>
  modoConfirmacao: string
  fotos: Photo[]
  esportes: Sport[]
  avaliacoes: unknown[]
  horarios: CourtSlot[]
}

export type CriarReservaPayload = {
  praticanteId: number
  quadraId: number
  esporteId: number
  data: string
  horarios: string[]
}

export type ResumoNovaReserva = {
  quadraId: number
  quadraNome: string
  esporteId: number
  esporteNome: string
  data: string
  inicio: string
  fim: string
  horas: number
  precoHora: number
  valorTotal: number
}

export type ConflitoReservaDetalhes = {
  horariosConflitantes: { inicio: string; fim: string; status: string }[]
  alternativas: { inicio: string; horarios: string[] }[]
}

export type CriacaoReservaResponse = {
  reserva: Reservation
  resumo: ResumoNovaReserva
  mensagem: string
  notificacao: {
    registrada: boolean
    titulo: string
    mensagem: string
    envioExternoSimulado: boolean
  } | null
}

export type ReservationUserSummary = {
  id: number
  nome: string
  nomeUsuario: string
  perfil?: string
}

export type ReservationHistory = {
  id: number
  statusAnterior: string | null
  statusNovo: string
  observacao: string | null
  criadoEm: string
  usuarioResponsavel: ReservationUserSummary | null
}

export type ReservationTransaction = {
  id: number
  gatewayTxId: string
  tipo: string
  valor: string | number
  status: string
  criadoEm: string
  usuarioResponsavel: ReservationUserSummary | null
}

export type ReservationNotification = {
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
  esporteId?: number | null
  esporte?: Sport | null
  expiraEm?: string | null
  criadoEm: string
  quadra: {
    id: number
    nome: string
    endereco: string
    modoConfirmacao: string
    proprietarioId: number
  }
  praticante: ReservationUserSummary | null
  historicos: ReservationHistory[]
  transacoes: ReservationTransaction[]
  notificacoes: ReservationNotification[]
}

export type ReservationActionResponse = {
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
