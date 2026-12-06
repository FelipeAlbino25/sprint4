export async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.error || 'Não foi possível concluir a solicitação. Tente novamente.')
  }
  return response.status === 204 ? undefined as T : response.json()
}
