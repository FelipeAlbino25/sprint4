
import { useState, type FormEvent } from 'react'
import { request } from '../lib/api'
import type { UserSession } from '../lib/auth'

type TipoCadastro = 'PROPRIETARIO' | 'QUADRA'

type Cadastro = {
  id: number
  nome: string
  [campo: string]: unknown
}

type Pendentes = {
  proprietarios: Cadastro[]
  quadras: Cadastro[]
}

export function AdminApprovals({ user }: { user: UserSession }) {
  const [senha, setSenha] = useState('')
  const [autorizado, setAutorizado] = useState(false)
  const [tipo, setTipo] = useState<TipoCadastro>('PROPRIETARIO')
  const [dados, setDados] = useState<Pendentes>({
    proprietarios: [],
    quadras: [],
  })
  const [rejeitando, setRejeitando] = useState<number | null>(null)
  const [justificativa, setJustificativa] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [erro, setErro] = useState('')
  const [busy, setBusy] = useState(false)

  function headers() {
    const credenciais = `${user.nomeUsuario}:${senha}`
    const bytes = new TextEncoder().encode(credenciais)
    return {
      Authorization: `Basic ${btoa(
        Array.from(bytes, byte => String.fromCharCode(byte)).join('')
      )}`,
    }
  }

  async function listarPendentes() {
    const resposta = await request<Pendentes>(
      '/api/aprovacoes/pendentes',
      { headers: headers() }
    )
    setDados(resposta)
  }

  async function autenticar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro('')
    setBusy(true)

    try {
      await listarPendentes()
      setAutorizado(true)
    } catch (e) {
      setErro((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function decidir(id: number, aprovado: boolean) {
    setErro('')
    setMensagem('')

    if (!aprovado && !justificativa.trim()) {
      setErro('Informe a justificativa da rejeição.')
      return
    }

    setBusy(true)

    try {
      const acao = aprovado ? 'aprovar' : 'rejeitar'

      const resposta = await request<{ mensagem: string }>(
        `/api/aprovacoes/${id}/${acao}`,
        {
          method: 'PATCH',
          headers: headers(),
          body: JSON.stringify({
            tipo,
            justificativa,
          }),
        }
      )

      setMensagem(resposta.mensagem)
      setRejeitando(null)
      setJustificativa('')
      await listarPendentes()
    } catch (e) {
      setErro((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const cadastros = tipo === 'PROPRIETARIO'
    ? dados.proprietarios
    : dados.quadras

  const botao =
    'rounded-lg bg-primary px-4 py-2 font-semibold text-on-primary disabled:opacity-50'

  return (
    <section className="mt-8 rounded-xl border border-surface-high bg-surface-lowest p-6">
      <h2 className="font-display text-2xl font-semibold">
        Aprovação de cadastros
      </h2>

      <p className="mb-5 mt-2 text-on-surface-variant">
        Analise as solicitações de proprietários e quadras.
      </p>

      {erro && (
        <p role="alert" className="my-4 rounded-lg bg-red-50 p-3 text-red-700">
          {erro}
        </p>
      )}

      {mensagem && (
        <p role="status" className="my-4 rounded-lg bg-green-50 p-3 text-green-700">
          {mensagem}
        </p>
      )}

      {!autorizado ? (
        <form onSubmit={autenticar} className="grid max-w-sm gap-3">
          <label htmlFor="senha-admin">
            Confirme sua senha de administrador
          </label>

          <input
            id="senha-admin"
            type="password"
            autoComplete="current-password"
            value={senha}
            onChange={e => setSenha(e.target.value)}
            className="rounded-lg border border-surface-high p-3"
            required
          />

          <button className={botao} disabled={busy}>
            Acessar solicitações
          </button>
        </form>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap gap-3">
            <button
              className={`${botao} ${tipo !== 'PROPRIETARIO' ? 'opacity-60' : ''}`}
              disabled={busy}
              onClick={() => {
                setTipo('PROPRIETARIO')
                setRejeitando(null)
                setJustificativa('')
              }}
            >
              Proprietários ({dados.proprietarios.length})
            </button>

            <button
              className={`${botao} ${tipo !== 'QUADRA' ? 'opacity-60' : ''}`}
              disabled={busy}
              onClick={() => {
                setTipo('QUADRA')
                setRejeitando(null)
                setJustificativa('')
              }}
            >
              Quadras ({dados.quadras.length})
            </button>
          </div>

          {cadastros.length === 0 && (
            <p className="text-on-surface-variant">
              Nenhuma solicitação pendente.
            </p>
          )}

          <div className="grid gap-4">
            {cadastros.map(cadastro => (
              <article
                key={cadastro.id}
                className="rounded-xl border border-surface-high p-5"
              >
                <h3 className="text-lg font-semibold">
                  {cadastro.nome}
                </h3>

                <p className="mb-3 text-sm text-amber-700">
                  Pendente de aprovação
                </p>

                <details className="mb-4">
                  <summary className="cursor-pointer font-medium">
                    Visualizar dados do cadastro
                  </summary>

                  <dl className="mt-3 grid gap-2 text-sm">
                    {Object.entries(cadastro)
                      .filter(([campo]) => campo !== 'senha')
                      .map(([campo, valor]) => (
                        <div key={campo} className="break-all">
                          <dt className="font-semibold">
                            {campo}
                          </dt>
                          <dd>
                            {typeof valor === 'object'
                              ? JSON.stringify(valor)
                              : String(valor ?? 'Não informado')}
                          </dd>
                        </div>
                      ))}
                  </dl>
                </details>

                {rejeitando === cadastro.id ? (
                  <div className="grid gap-3">
                    <label>Justificativa da rejeição</label>

                    <textarea
                      value={justificativa}
                      onChange={e => setJustificativa(e.target.value)}
                      placeholder="Informe o motivo da rejeição"
                      className="rounded-lg border border-surface-high p-3"
                      required
                    />

                    <div className="flex flex-wrap gap-3">
                      <button
                        disabled={busy || !justificativa.trim()}
                        className="rounded-lg bg-red-700 px-4 py-2 text-white disabled:opacity-50"
                        onClick={() => decidir(cadastro.id, false)}
                      >
                        Confirmar rejeição
                      </button>

                      <button
                        disabled={busy}
                        onClick={() => {
                          setRejeitando(null)
                          setJustificativa('')
                        }}
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-3">
                    <button
                      disabled={busy}
                      className={botao}
                      onClick={() => decidir(cadastro.id, true)}
                    >
                      Aprovar
                    </button>

                    <button
                      disabled={busy}
                      className="rounded-lg border border-red-700 px-4 py-2 text-red-700"
                      onClick={() => {
                        setRejeitando(cadastro.id)
                        setJustificativa('')
                      }}
                    >
                      Rejeitar
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
