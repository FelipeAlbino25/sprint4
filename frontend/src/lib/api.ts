export class ApiError extends Error {
  readonly status: number
  readonly detalhes?: unknown

  constructor(message: string, status: number, detalhes?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.detalhes = detalhes
  }
}

export async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new ApiError(
      body.error || 'Não foi possível concluir a solicitação. Tente novamente.',
      response.status,
      body.detalhes,
    )
  }
  return response.status === 204 ? undefined as T : response.json()
}
