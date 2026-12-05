export type PerfilUsuario = 'ADMINISTRADOR' | 'PROPRIETARIO' | 'PRATICANTE'

export type UserSession = {
  id: number
  nomeUsuario: string
  nome: string
  perfil: PerfilUsuario
}

const STORAGE_KEY = 'multicourts_usuario'

export function loadSession(): UserSession | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<UserSession>
    if (
      typeof parsed.id === 'number' &&
      typeof parsed.nomeUsuario === 'string' &&
      typeof parsed.nome === 'string' &&
      typeof parsed.perfil === 'string'
    ) {
      return parsed as UserSession
    }
    return null
  } catch {
    return null
  }
}

export function saveSession(session: UserSession): void {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      id: session.id,
      nomeUsuario: session.nomeUsuario,
      nome: session.nome,
      perfil: session.perfil,
    }),
  )
}

export function clearSession(): void {
  window.localStorage.removeItem(STORAGE_KEY)
}

export function getInitials(nome: string): string {
  const parts = nome.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'US'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export const perfilLabel: Record<PerfilUsuario, string> = {
  ADMINISTRADOR: 'Administrador',
  PROPRIETARIO: 'Proprietário',
  PRATICANTE: 'Praticante',
}

