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
  horarios: { hora: string; disponivel: boolean }[]
}
