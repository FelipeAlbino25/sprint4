import { useState, type FormEvent } from 'react'
import type { UserSession } from './auth'

type LoginPageProps = {
  onLogin: (session: UserSession) => void
}

export function LoginPage({ onLogin }: LoginPageProps) {
  const [nomeUsuario, setNomeUsuario] = useState('')
  const [senha, setSenha] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError(null)

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nomeUsuario, senha }),
      })

      const body = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(body.error || `Falha ao realizar login (${response.status})`)
      }

      onLogin({
        id: body.id,
        nomeUsuario: body.nomeUsuario,
        nome: body.nome,
        perfil: body.perfil,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível realizar o login')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-shell">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-brand">
          <span className="brand-mark">q.</span>
          <span>
            quadra<span className="brand-light">base</span>
            <small>ACESSO AO SISTEMA</small>
          </span>
        </div>

        <div className="login-heading">
          <div className="eyebrow">AUTENTICAÇÃO</div>
          <h1 id="login-title">Entrar na plataforma</h1>
          <p>Informe seu nome de usuário e senha para acessar as funcionalidades do seu perfil.</p>
        </div>

        {error && (
          <div className="notice error login-notice" role="alert">
            <span>!</span>
            <div>{error}</div>
            <button type="button" onClick={() => setError(null)} aria-label="Fechar aviso">
              ×
            </button>
          </div>
        )}

        <form className="login-form" onSubmit={(event) => void handleSubmit(event)}>
          <label className="field">
            <span>Nome de usuário <b>*</b></span>
            <input
              required
              autoFocus
              autoComplete="username"
              value={nomeUsuario}
              onChange={(event) => setNomeUsuario(event.target.value)}
              placeholder="Digite seu nome de usuário"
              disabled={busy}
            />
          </label>

          <label className="field">
            <span>Senha <b>*</b></span>
            <input
              required
              type="password"
              autoComplete="current-password"
              value={senha}
              onChange={(event) => setSenha(event.target.value)}
              placeholder="Digite sua senha"
              disabled={busy}
            />
          </label>

          <button type="submit" className="button primary login-submit" disabled={busy}>
            {busy ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </section>
    </div>
  )
}

