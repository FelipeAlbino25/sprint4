import { useState, type FormEvent } from 'react'
import { BrandMark } from '../components/BrandMark'
import { Button } from '../components/Button'
import { Field } from '../components/Field'
import { Input } from '../components/Input'
import type { UserSession } from '../lib/auth'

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
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-surface p-6">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-secondary-container/50 blur-3xl" aria-hidden="true" />

      <section className="relative w-[min(440px,100%)] rounded-xl border border-surface-high border-t-4 border-t-primary bg-surface-lowest p-8 shadow-ambient max-500:p-6" aria-labelledby="login-title">
        <div className="mb-8 flex items-center gap-3 font-display text-[22px] font-bold leading-[1.15] tracking-[-0.02em] text-on-surface">
          <span className="grid h-12 w-12 place-items-center rounded-lg bg-primary text-on-primary">
            <BrandMark className="h-7 w-7" />
          </span>
          <span>
            Multi<span className="font-medium text-tertiary">Courts</span>
            <small className="mt-1 block font-sans text-[10px] font-semibold uppercase leading-none tracking-[0.14em] text-outline">Acesso ao sistema</small>
          </span>
        </div>

        <div className="mb-6">
          <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">Autenticação</div>
          <h1 id="login-title" className="m-0 font-display text-headline-lg text-on-surface max-500:text-headline-lg-mobile">Entrar na plataforma</h1>
          <p className="mt-2 text-body-md text-on-surface-variant">Informe seu nome de usuário e senha para acessar as funcionalidades do seu perfil.</p>
        </div>

        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-lg border border-error/20 bg-error-container px-4 py-3 text-[14px] font-medium text-on-error-container" role="alert">
            <span className="font-bold">!</span>
            <div>{error}</div>
            <button type="button" className="ml-auto rounded-full p-1 text-[18px] leading-none opacity-70 transition hover:opacity-100" onClick={() => setError(null)} aria-label="Fechar aviso">
              ×
            </button>
          </div>
        )}

        <form className="grid gap-4" onSubmit={(event) => void handleSubmit(event)}>
          <Field label="Nome de usuário" required>
            <Input
              required
              autoFocus
              autoComplete="username"
              value={nomeUsuario}
              onChange={(event) => setNomeUsuario(event.target.value)}
              placeholder="Digite seu nome de usuário"
              disabled={busy}
            />
          </Field>

          <Field label="Senha" required>
            <Input
              required
              type="password"
              autoComplete="current-password"
              value={senha}
              onChange={(event) => setSenha(event.target.value)}
              placeholder="Digite sua senha"
              disabled={busy}
            />
          </Field>

          <div className="flex justify-end">
            <Button variant="text" size="sm" className="-my-1.5 px-2 text-[13px]" disabled={busy}>
              Esqueci minha senha
            </Button>
          </div>

          <Button type="submit" size="lg" className="mt-1 w-full" disabled={busy}>
            {busy ? 'Entrando…' : 'Entrar'}
          </Button>
        </form>
      </section>
    </div>
  )
}
